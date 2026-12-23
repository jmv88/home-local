// Widgets for the home screen and the lock screen: the house's mean temperature, outside, and each room (radiator on =
// orange dot). Refreshed every 15 minutes and after a Siri command; the last answer is kept for when Home is offline.
import WidgetKit
import SwiftUI

struct HomeEntry: TimelineEntry {
    let date: Date
    let state: HomeState?
    let note: String?
}

struct HomeProvider: TimelineProvider {
    func placeholder(in context: Context) -> HomeEntry { HomeEntry(date: .now, state: .sample, note: nil) }

    func getSnapshot(in context: Context, completion: @escaping (HomeEntry) -> Void) {
        if context.isPreview { completion(placeholder(in: context)); return }
        Task { completion(await load()) }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<HomeEntry>) -> Void) {
        Task {
            let e = await load()
            completion(Timeline(entries: [e], policy: .after(Date().addingTimeInterval(15 * 60))))
        }
    }

    private func load() async -> HomeEntry {
        do { return HomeEntry(date: .now, state: try await HomeAPI.state(), note: nil) }
        catch HomeError.notLinked { return HomeEntry(date: .now, state: nil, note: WText.openApp) }
        catch { return HomeEntry(date: .now, state: HomeAPI.cached(), note: WText.offline) }
    }
}

enum WText {
    static var openApp: String { ["de": "Öffne die Home-App und melde dich an.", "ro": "Deschide aplicatia Home si autentifica-te."][HomeStore.lang] ?? "Open the Home app and log in." }
    static var offline: String { ["de": "offline", "ro": "offline"][HomeStore.lang] ?? "offline" }
    static var outside: String { ["de": "Draußen", "ro": "Afara"][HomeStore.lang] ?? "Outside" }
}

private let accent = Color(red: 1.0, green: 0.48, blue: 0.20)
private let ink = Color(red: 0.20, green: 0.17, blue: 0.16)

struct HomeWidgetView: View {
    @Environment(\.widgetFamily) private var family
    let entry: HomeEntry

    var body: some View {
        content.containerBackground(for: .widget) {
            if family.isAccessory { Color.clear } else { Color(red: 0.953, green: 0.925, blue: 0.910) }
        }
    }

    @ViewBuilder private var content: some View {
        if let s = entry.state {
            switch family {
            case .accessoryInline:
                Text("\(s.label ?? "Home") \(HomeFormat.temp(s.house)) · \(WText.outside) \(HomeFormat.temp(s.out))")
            case .accessoryCircular:
                VStack(spacing: 0) {
                    Image(systemName: "house.fill").font(.caption2)
                    Text(HomeFormat.temp(s.house)).font(.system(.title3, design: .rounded).weight(.semibold)).minimumScaleFactor(0.6)
                }
            case .accessoryRectangular:
                VStack(alignment: .leading, spacing: 1) {
                    ForEach(s.rooms.prefix(3), id: \.self) { r in
                        HStack(spacing: 4) {
                            Text(r.name).lineLimit(1)
                            Spacer(minLength: 2)
                            Text(HomeFormat.temp(r.t)).monospacedDigit()
                            if r.h == true { Image(systemName: "flame.fill").font(.caption2) }
                        }.font(.caption)
                    }
                }
            case .systemSmall:
                VStack(alignment: .leading, spacing: 4) {
                    head(s)
                    Spacer(minLength: 0)
                    ForEach(s.rooms.prefix(4), id: \.self) { row($0, small: true) }
                }
            default:
                VStack(alignment: .leading, spacing: 6) {
                    head(s)
                    Spacer(minLength: 0)
                    let rooms = family == .systemLarge ? Array(s.rooms.prefix(10)) : Array(s.rooms.prefix(4))
                    ForEach(rooms, id: \.self) { row($0, small: false) }
                    if let n = entry.note { Text(n).font(.caption2).foregroundStyle(.secondary) }
                }
            }
        } else {
            VStack(spacing: 6) {
                Image(systemName: "house.fill").font(.title2).foregroundStyle(accent)
                Text(entry.note ?? WText.openApp).font(.caption).multilineTextAlignment(.center).foregroundStyle(ink)
            }
        }
    }

    private func head(_ s: HomeState) -> some View {
        HStack(alignment: .firstTextBaseline) {
            Image(systemName: "house.fill").foregroundStyle(accent)
            Text(HomeFormat.temp(s.house)).font(.system(.title2, design: .rounded).weight(.semibold)).foregroundStyle(ink)
            Spacer(minLength: 2)
            if s.out != nil {
                Text("\(WText.outside) \(HomeFormat.temp(s.out))").font(.caption2).foregroundStyle(.secondary).lineLimit(1).minimumScaleFactor(0.7)
            }
        }
    }

    private func row(_ r: HomeState.Room, small: Bool) -> some View {
        HStack(spacing: 6) {
            Circle().fill(r.h == true ? accent : Color.gray.opacity(0.3)).frame(width: 7, height: 7)
            Text(r.name).lineLimit(1).foregroundStyle(ink)
            Spacer(minLength: 2)
            Text(HomeFormat.temp(r.t)).monospacedDigit().foregroundStyle(ink)
            if !small, let set = r.s { Text("→ " + HomeFormat.temp(set)).monospacedDigit().foregroundStyle(.secondary) }
        }
        .font(small ? .caption : .subheadline)
    }
}

extension WidgetFamily {
    var isAccessory: Bool { self == .accessoryInline || self == .accessoryCircular || self == .accessoryRectangular }
}

struct HomeWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "HomeWidget", provider: HomeProvider()) { e in
            HomeWidgetView(entry: e)
        }
        .configurationDisplayName("Home")
        .description("Rooms and temperatures")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryInline, .accessoryCircular, .accessoryRectangular])
    }
}

@main
struct HomeWidgets: WidgetBundle {
    var body: some Widget { HomeWidget() }
}
