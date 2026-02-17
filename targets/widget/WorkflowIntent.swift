import Foundation
import AppIntents
import OSLog

struct WorkflowListItem: AppEntity, Decodable, Sendable {
    static var defaultQuery = WorkflowQuery()
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Select Workflow"
    
    var displayRepresentation: DisplayRepresentation {
        DisplayRepresentation(title: "\(name)")
    }
    
    let id: String
    let name: String
    let workflowId: String
    let connection: Connection
}

private let workflowIntentLogger = Logger(subsystem: "nathan.widget", category: "WorkflowIntent")

private actor WorkflowOptionsCache {
    private var cachedOptions: [WorkflowListItem] = []
    private var cacheValidUntil: Date = .distantPast
    private var authBackoffUntil: Date = .distantPast
    private var inFlightTask: Task<[WorkflowListItem], Never>?
    private let cacheTTL: TimeInterval = 45
    private let authBackoffTTL: TimeInterval = 120
    
    func options(loader: @escaping () async -> (options: [WorkflowListItem], authFailed: Bool)) async -> [WorkflowListItem] {
        let now = Date()
        
        if now < authBackoffUntil {
            workflowIntentLogger.debug("Returning cached workflow options during auth backoff")
            return cachedOptions
        }
        
        if now < cacheValidUntil {
            workflowIntentLogger.debug("Returning cached workflow options")
            return cachedOptions
        }
        
        if let inFlightTask {
            workflowIntentLogger.debug("Awaiting in-flight workflow options request")
            return await inFlightTask.value
        }
        
        let task = Task<[WorkflowListItem], Never> {
            let result = await loader()
            return await self.commit(result: result)
        }
        inFlightTask = task
        return await task.value
    }
    
    private func commit(result: (options: [WorkflowListItem], authFailed: Bool)) -> [WorkflowListItem] {
        if result.authFailed && result.options.isEmpty && !cachedOptions.isEmpty {
            workflowIntentLogger.debug("Keeping cached workflow options after auth failure")
        } else {
            cachedOptions = result.options
        }
        
        cacheValidUntil = Date().addingTimeInterval(cacheTTL)
        authBackoffUntil = result.authFailed ? Date().addingTimeInterval(authBackoffTTL) : .distantPast
        inFlightTask = nil
        
        return cachedOptions
    }
}

private let workflowOptionsCache = WorkflowOptionsCache()

private func loadWorkflowOptions() async -> (options: [WorkflowListItem], authFailed: Bool) {
    var options: [WorkflowListItem] = []
    var authFailed = false
    
    guard let sharedDefaults = UserDefaults(suiteName: appGroupName),
          let rawConnections = sharedDefaults.data(forKey: connectionsKey) else {
        workflowIntentLogger.error("Missing shared defaults or connections data appGroup=\(appGroupName) key=\(connectionsKey)")
        return (options, false)
    }
    
    let connections = (try? JSONDecoder().decode([Connection].self, from: rawConnections)) ?? []
    workflowIntentLogger.debug("Decoded connections count=\(connections.count)")
    
    for connection in connections {
        guard !connection.id.isEmpty, !connection.url.isEmpty, !connection.authToken.isEmpty else { continue }
        
        workflowIntentLogger.debug("Fetching workflows for connection id=\(connection.id)")
        do {
            let workflows = try await fetchWorkflows(connection: connection)
            workflowIntentLogger.debug("Fetched workflows count=\(workflows.count) for connection id=\(connection.id)")
            
            for workflow in workflows {
                options.append(
                    WorkflowListItem(
                        id: "\(connection.id):\(workflow.id)",
                        name: workflow.name,
                        workflowId: workflow.id,
                        connection: connection
                    )
                )
            }
        } catch let error as NSError {
            if error.code == 401 || error.code == 403 {
                authFailed = true
                workflowIntentLogger.error("Auth failed for connection id=\(connection.id) status=\(error.code)")
            } else {
                workflowIntentLogger.error("Error fetching workflows for connection id=\(connection.id) error=\(String(describing: error))")
            }
        } catch {
            workflowIntentLogger.error("Error fetching workflows for connection id=\(connection.id) error=\(String(describing: error))")
        }
    }
    
    return (options, authFailed)
}

struct WorkflowQuery: EntityQuery {
    func getSharedOptions() async throws -> [WorkflowListItem] {
        workflowIntentLogger.debug("getSharedOptions invoked for WorkflowQuery")
        return await workflowOptionsCache.options(loader: loadWorkflowOptions)
    }
    
    func entities(for identifiers: [WorkflowListItem.ID]) async throws -> [WorkflowListItem] {
        workflowIntentLogger.debug("entities(for:) called identifiers count=\(identifiers.count)")
        return try await getSharedOptions().filter { identifiers.contains($0.id) }
    }
    
    func suggestedEntities() async throws -> [WorkflowListItem] {
        workflowIntentLogger.debug("suggestedEntities requested")
        return try await getSharedOptions()
    }
    
    func defaultResult() async -> WorkflowListItem? {
        workflowIntentLogger.debug("defaultResult requested")
        return try? await getSharedOptions().first
    }
}

func parseWorkflowItemId(_ compositeId: String) -> (connectionId: String, workflowId: String)? {
    let parts = compositeId.split(separator: ":", maxSplits: 1)
    guard parts.count == 2 else { return nil }
    return (String(parts[0]), String(parts[1]))
}
