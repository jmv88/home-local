// Siri and the Shortcuts app: a free command (like the Command button in Home), the status of all rooms, one room's
// temperature. Each runs without opening the app, through the app's own link.
import AppIntents
import WidgetKit

struct HomeCommand: AppIntent {
    static var title: LocalizedStringResource = "Home command"
    static var description = IntentDescription("Tell Home what the heating should do, in German or Romanian.")
    static var openAppWhenRun = false

    @Parameter(title: "Command", requestValueDialog: IntentDialog("What should Home do?"))
    var text: String

    func perform() async throws -> some IntentResult & ProvidesDialog {
        let reply = try await HomeAPI.command(text)
        WidgetCenter.shared.reloadAllTimelines()
        return .result(dialog: "\(reply)")
    }
}

struct HomeStatus: AppIntent {
    static var title: LocalizedStringResource = "Home status"
    static var description = IntentDescription("The temperature in every room.")
    static var openAppWhenRun = false

    func perform() async throws -> some IntentResult & ProvidesDialog {
        let s = try await HomeAPI.state()
        let rooms = s.rooms.map { "\($0.name) \(HomeFormat.spoken($0.t))" }.joined(separator: ", ")
        return .result(dialog: "\(rooms)")
    }
}

struct RoomEntity: AppEntity {
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Room"
    static var defaultQuery = RoomQuery()
    var id: String
    var displayRepresentation: DisplayRepresentation { DisplayRepresentation(title: "\(id)") }
}

struct RoomQuery: EntityQuery {
    func entities(for identifiers: [String]) async throws -> [RoomEntity] { identifiers.map { RoomEntity(id: $0) } }
    func suggestedEntities() async throws -> [RoomEntity] {
        let rooms = (try? await HomeAPI.state().rooms) ?? HomeAPI.cached()?.rooms ?? []
        return rooms.map { RoomEntity(id: $0.name) }
    }
}

struct SetRoom: AppIntent {
    static var title: LocalizedStringResource = "Set room temperature"
    static var openAppWhenRun = false

    @Parameter(title: "Room", requestValueDialog: IntentDialog("Which room?"))
    var room: RoomEntity

    @Parameter(title: "Temperature", requestValueDialog: IntentDialog("How many degrees?"))
    var temp: Double

    func perform() async throws -> some IntentResult & ProvidesDialog {
        guard temp >= 5, temp <= 25 else { return .result(dialog: "Between 5 and 25 degrees, please.") }
        let t = String(format: "%g", (temp * 2).rounded() / 2).replacingOccurrences(of: ".", with: ",")
        let reply = try await HomeAPI.command("\(room.id) auf \(t) Grad")
        WidgetCenter.shared.reloadAllTimelines()
        return .result(dialog: "\(reply)")
    }
}

struct HomeShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: HomeCommand(), phrases: ["Tell \(.applicationName)", "\(.applicationName) command"],
                    shortTitle: "Command", systemImageName: "mic")
        AppShortcut(intent: HomeStatus(), phrases: ["\(.applicationName) status", "How warm is it in \(.applicationName)"],
                    shortTitle: "Status", systemImageName: "thermometer.medium")
        AppShortcut(intent: SetRoom(), phrases: ["Set \(\.$room) in \(.applicationName)"],
                    shortTitle: "Set room", systemImageName: "thermometer.sun")
    }
}
