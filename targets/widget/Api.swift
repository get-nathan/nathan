import Foundation

func fetchWorkflows(connection: Connection) async throws -> [N8nWorkflow] {
    let url = "\(connection.url)/rest/workflows"
    
    let params = FetchParams<NoBody>(
        method: HTTPMethod.GET,
        url: url,
        token: connection.authToken,
        browserId: connection.browserId
    )
    
    let response: WorkflowsResponse = try await httpRequest(params: params)
    return response.data
}

func fetchRecentExecutions(connection: Connection, workflowId: String? = nil, limit: Int = 10) async throws -> ExecutionsResponse {
    var url = "\(connection.url)/rest/executions?limit=\(limit)"
    
    if let workflowId = workflowId {
        let filterJson = "{\"workflowId\":\"\(workflowId)\"}"
        if let encoded = filterJson.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) {
            url += "&filter=\(encoded)"
        }
    }
    
    let params = FetchParams<NoBody>(
        method: HTTPMethod.GET,
        url: url,
        token: connection.authToken,
        browserId: connection.browserId
    )
    
    let response: DataWrapper<ExecutionsResponse> = try await httpRequest(params: params)
    return response.data
}

func fetchWorkflowStats(connection: Connection, workflow: N8nWorkflow) async throws -> WorkflowStats {
    let executions = try await fetchRecentExecutions(connection: connection, workflowId: workflow.id, limit: 1)
    let lastExecution = executions.results.first
    
    return WorkflowStats(
        connectionId: connection.id,
        workflowId: workflow.id,
        name: workflow.name,
        active: workflow.active,
        totalExecutions: executions.count,
        lastStatus: lastExecution?.status,
        lastExecutionAt: lastExecution?.stoppedAt ?? lastExecution?.startedAt
    )
}

func fetchAllWorkflowsWithStats(connection: Connection, limit: Int = 20) async throws -> [WorkflowStats] {
    let workflows = try await fetchWorkflows(connection: connection)
    let limitedWorkflows = Array(workflows.prefix(limit))
    
    return await withTaskGroup(of: WorkflowStats?.self) { group in
        for workflow in limitedWorkflows {
            group.addTask {
                do {
                    return try await fetchWorkflowStats(connection: connection, workflow: workflow)
                } catch {
                    return WorkflowStats(
                        connectionId: connection.id,
                        workflowId: workflow.id,
                        name: workflow.name,
                        active: workflow.active,
                        totalExecutions: 0,
                        lastStatus: nil,
                        lastExecutionAt: nil
                    )
                }
            }
        }
        
        var results: [WorkflowStats] = []
        for await stat in group {
            if let s = stat {
                results.append(s)
            }
        }
        return results.sorted {
            let a = $0.lastExecutionAt ?? ""
            let b = $1.lastExecutionAt ?? ""
            return a > b
        }
    }
}

func fetchAllWorkflowsStats() async -> (workflows: [WorkflowStats], isTokenExpired: Bool) {
    guard let sharedDefaults = UserDefaults(suiteName: appGroupName),
          let rawConnections = sharedDefaults.data(forKey: connectionsKey) else {
        return ([], false)
    }
    
    let connections = (try? JSONDecoder().decode([Connection].self, from: rawConnections)) ?? []
    let validConnections = connections.filter { !$0.authToken.isEmpty }
    
    if validConnections.isEmpty {
        return ([], true)
    }
    
    var tokenExpired = false
    
    let results = await withTaskGroup(of: (workflows: [WorkflowStats], expired: Bool).self) { group in
        for connection in validConnections {
            group.addTask {
                do {
                    let stats = try await fetchAllWorkflowsWithStats(connection: connection, limit: 20)
                    return (stats, false)
                } catch let error as NSError {
                    if error.code == 401 || error.code == 403 {
                        return ([], true)
                    }
                    return ([], false)
                }
            }
        }
        
        var allWorkflows: [WorkflowStats] = []
        var anyExpired = false
        for await result in group {
            allWorkflows.append(contentsOf: result.workflows)
            if result.expired { anyExpired = true }
        }
        return (allWorkflows, anyExpired)
    }
    
    tokenExpired = results.1
    
    let sorted = results.0.sorted {
        let a = $0.lastExecutionAt ?? ""
        let b = $1.lastExecutionAt ?? ""
        return a > b
    }
    
    return (sorted, tokenExpired)
}
