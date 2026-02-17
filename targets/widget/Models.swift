import Foundation

let appGroupName: String = "group.com.n8n.mobile"
let connectionsKey: String = "connections"
let isSubscribedKey: String = "isSubscribed"

struct Connection: Decodable, Encodable, Sendable {
    let id: String
    let url: String
    let email: String
    let authToken: String
    let browserId: String
    
    enum CodingKeys: String, CodingKey {
        case id, url, email, authToken, browserId
    }
    
    init(id: String, url: String, email: String, authToken: String, browserId: String) {
        self.id = id
        self.url = url
        self.email = email
        self.authToken = authToken
        self.browserId = browserId
    }
    
    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        
        id = try container.decodeIfPresent(String.self, forKey: .id) ?? ""
        url = try container.decodeIfPresent(String.self, forKey: .url) ?? ""
        email = try container.decodeIfPresent(String.self, forKey: .email) ?? ""
        authToken = try container.decodeIfPresent(String.self, forKey: .authToken) ?? ""
        browserId = try container.decodeIfPresent(String.self, forKey: .browserId) ?? ""
    }
}

enum WidgetApiError: Error {
    case tokenExpired
}

struct N8nWorkflow: Decodable, Sendable {
    let id: String
    let name: String
    let active: Bool
    let updatedAt: String
}

struct WorkflowsResponse: Decodable, Sendable {
    let count: Int
    let data: [N8nWorkflow]
}

struct N8nExecution: Decodable, Sendable {
    let id: String
    let workflowId: String
    let status: String?
    let startedAt: String?
    let stoppedAt: String?
    
    enum CodingKeys: String, CodingKey {
        case id, workflowId, status, startedAt, stoppedAt
    }
    
    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        
        id = try container.decodeIfPresent(String.self, forKey: .id) ?? ""
        workflowId = try container.decodeIfPresent(String.self, forKey: .workflowId) ?? ""
        status = try container.decodeIfPresent(String.self, forKey: .status)
        startedAt = try container.decodeIfPresent(String.self, forKey: .startedAt)
        stoppedAt = try container.decodeIfPresent(String.self, forKey: .stoppedAt)
    }
}

struct ExecutionsResponse: Decodable, Sendable {
    let results: [N8nExecution]
    let count: Int
}

struct DataWrapper<T: Decodable>: Decodable, Sendable where T: Sendable {
    let data: T
}

struct WorkflowStats: Sendable {
    let connectionId: String
    let workflowId: String
    let name: String
    let active: Bool
    let totalExecutions: Int
    let lastStatus: String?
    let lastExecutionAt: String?
}
