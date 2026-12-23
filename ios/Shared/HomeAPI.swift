// Shared by the app and the widget: where Home is, the app's own link (a key of its own, no password) and the two calls
// the link allows: the house summary (widgets, Siri status) and a voice command (Siri).
import Foundation

enum HomeStore {
    static let fallbackGroup = "group.io.github.jmv88.home"
    // SideStore / AltStore sign the app with their own team and rename the app group; they list the new name here
    static var groupID: String {
        if let g = Bundle.main.object(forInfoDictionaryKey: "ALTAppGroups") as? [String], let first = g.first { return first }
        return fallbackGroup
    }
    static var shared: UserDefaults { UserDefaults(suiteName: groupID) ?? .standard }

    static var hookURL: String? {
        get { shared.string(forKey: "hook") ?? UserDefaults.standard.string(forKey: "hook") }
        set { shared.set(newValue, forKey: "hook"); UserDefaults.standard.set(newValue, forKey: "hook") }
    }
    static var cachedState: Data? {
        get { shared.data(forKey: "state") }
        set { shared.set(newValue, forKey: "state") }
    }
    // the address from the iPhone's Settings > Home (Settings.bundle), default the portal
    static var siteURL: URL {
        let s = (UserDefaults.standard.string(forKey: "site") ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        if let u = URL(string: s), let scheme = u.scheme, scheme.hasPrefix("http"), u.host != nil { return u }
        return URL(string: "https://home.jurma.site")!
    }
    // German or Romanian for Home's answers; English only for the widget labels
    static var lang: String {
        let l = Locale.preferredLanguages.first ?? "en"
        if l.hasPrefix("de") { return "de" }
        if l.hasPrefix("ro") { return "ro" }
        return "en"
    }
}

struct HomeState: Codable {
    struct Room: Codable, Hashable {
        let name: String
        let t: Double?
        let s: Double?
        let h: Bool?
        let hum: Double?
    }
    let at: Double?
    let house: Double?
    let out: Double?
    let who: String?
    let rooms: [Room]
    let label: String?
    let outL: String?

    static let sample = HomeState(at: nil, house: 22.1, out: 4.5, who: "home", rooms: [
        Room(name: "Sufragerie", t: 22.4, s: 22, h: true, hum: 48), Room(name: "Dormitor", t: 21.8, s: 22, h: false, hum: 50),
        Room(name: "Birou", t: 22.0, s: 22, h: false, hum: 47), Room(name: "Baie", t: 22.6, s: 23, h: true, hum: 55)], label: "Home", outL: "Outside")
}

struct CommandReply: Codable {
    let reply: String?
    let done: Bool?
}

enum HomeError: Error, CustomLocalizedStringResourceConvertible {
    case notLinked, offline, bad(Int)
    var localizedStringResource: LocalizedStringResource {
        switch self {
        case .notLinked: return "Open the Home app once and log in."
        case .offline, .bad: return "Home is not reachable right now."
        }
    }
}

enum HomeAPI {
    private static func request(_ url: URL, post: Data? = nil) async throws -> Data {
        var r = URLRequest(url: url)
        r.timeoutInterval = 12
        r.cachePolicy = .reloadIgnoringLocalCacheData
        if let post {
            r.httpMethod = "POST"
            r.setValue("application/json", forHTTPHeaderField: "Content-Type")
            r.httpBody = post
        }
        let res: (Data, URLResponse)
        do { res = try await URLSession.shared.data(for: r) } catch { throw HomeError.offline }
        let code = (res.1 as? HTTPURLResponse)?.statusCode ?? 0
        if code == 404 { throw HomeError.notLinked }
        guard code == 200 else { throw HomeError.bad(code) }
        return res.0
    }

    static func state() async throws -> HomeState {
        guard let h = HomeStore.hookURL, let u = URL(string: h + "/state?lang=" + HomeStore.lang) else { throw HomeError.notLinked }
        let d = try await request(u)
        let s = try JSONDecoder().decode(HomeState.self, from: d)
        HomeStore.cachedState = d
        return s
    }

    static func cached() -> HomeState? {
        guard let d = HomeStore.cachedState else { return nil }
        return try? JSONDecoder().decode(HomeState.self, from: d)
    }

    static func command(_ text: String) async throws -> String {
        guard let h = HomeStore.hookURL, let u = URL(string: h) else { throw HomeError.notLinked }
        var body: [String: String] = ["text": text]
        if HomeStore.lang != "en" { body["lang"] = HomeStore.lang }
        let d = try await request(u, post: try JSONSerialization.data(withJSONObject: body))
        let r = try JSONDecoder().decode(CommandReply.self, from: d)
        return r.reply ?? ""
    }

    // the page offers the portal form first, then the direct one: keep the first that answers
    static func firstWorking(_ urls: [String]) async -> String? {
        for s in urls {
            guard let u = URL(string: s + "/state") else { continue }
            if (try? await request(u)) != nil { return s }
        }
        return nil
    }
}

enum HomeFormat {
    static func temp(_ v: Double?) -> String {
        guard let v else { return "–" }
        return String(format: "%.1f°", v)
    }
    static func spoken(_ v: Double?) -> String {
        guard let v else { return "–" }
        let s = String(format: "%.1f", v)
        return (HomeStore.lang == "en" ? s : s.replacingOccurrences(of: ".", with: ",")) + " °C"
    }
}
