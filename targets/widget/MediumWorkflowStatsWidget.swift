import WidgetKit
import SwiftUI
import AppIntents

struct MediumWorkflowStatsAppIntentConfiguration: WidgetConfigurationIntent {
    static var title: LocalizedStringResource { "Workflow" }
    static var description: IntentDescription { "Select your workflow to view stats." }
    
    @Parameter(title: "Workflow")
    var workflow: WorkflowListItem?
}

struct MediumWorkflowStatsProvider: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> MediumWorkflowStatsEntry {
        MediumWorkflowStatsEntry(date: Date(), configuration: MediumWorkflowStatsAppIntentConfiguration(), isSubscribed: true, isTokenExpired: false, stats: nil)
    }
    
    func snapshot(for configuration: MediumWorkflowStatsAppIntentConfiguration, in context: Context) async -> MediumWorkflowStatsEntry {
        MediumWorkflowStatsEntry(date: Date(), configuration: configuration, isSubscribed: true, isTokenExpired: false, stats: WorkflowStats(connectionId: "1", workflowId: "abc", name: "Email Campaign", active: true, totalExecutions: 142, lastStatus: "success", lastExecutionAt: "2025-01-15T10:30:00Z"))
    }
    
    func timeline(for configuration: MediumWorkflowStatsAppIntentConfiguration, in context: Context) async -> Timeline<MediumWorkflowStatsEntry> {
        var isSubscribed: Bool = false
        var isTokenExpired: Bool = false
        var stats: WorkflowStats? = nil
        
        if let sharedDefaults = UserDefaults(suiteName: appGroupName) {
            isSubscribed = sharedDefaults.bool(forKey: isSubscribedKey)
        }
        
        if let workflow = configuration.workflow {
            let n8nWorkflow = N8nWorkflow(id: workflow.workflowId, name: workflow.name, active: true, updatedAt: "")
            do {
                stats = try await fetchWorkflowStats(connection: workflow.connection, workflow: n8nWorkflow)
            } catch let error as NSError {
                if error.code == 401 || error.code == 403 {
                    isTokenExpired = true
                }
            }
        }
        
        let entry = MediumWorkflowStatsEntry(date: Date(), configuration: configuration, isSubscribed: isSubscribed, isTokenExpired: isTokenExpired, stats: stats)
        let nextUpdate = Calendar.current.date(byAdding: .minute, value: 15, to: Date())!
        
        return Timeline(entries: [entry], policy: .after(nextUpdate))
    }
}

struct MediumWorkflowStatsEntry: TimelineEntry {
    let date: Date
    let configuration: MediumWorkflowStatsAppIntentConfiguration
    let isSubscribed: Bool
    let isTokenExpired: Bool
    let stats: WorkflowStats?
}

struct MediumWorkflowStatsInfoItemView: View {
    var color: String
    var label: String
    var value: String
    var icon: String
    
    var body: some View {
        VStack(alignment: .center, spacing: 8.0) {
            Image(systemName: icon)
                .font(.system(size: 16, weight: .semibold))
                .foregroundStyle(Color(color))
            Text(value)
                .font(.system(size: 28, weight: .bold))
                .foregroundStyle(Color("text"))
            Text(label)
                .font(.system(size: 14, weight: .bold))
                .foregroundStyle(Color(color))
        }
    }
}

func statusColor(_ status: String?) -> String {
    switch status {
    case "success": return "success"
    case "error", "crashed": return "danger"
    case "running", "waiting", "new": return "warning"
    default: return "textMuted"
    }
}

func statusLabel(_ status: String?) -> String {
    switch status {
    case "success": return "Success"
    case "error": return "Error"
    case "crashed": return "Crashed"
    case "running": return "Running"
    case "waiting": return "Waiting"
    default: return "—"
    }
}

struct MediumWorkflowStatsEntryView: View {
    var entry: MediumWorkflowStatsProvider.Entry
    
    var body: some View {
        let deepLink: String = {
            guard let workflow = entry.configuration.workflow else {
                return "n8n://"
            }
            return getAppDeepLink(connectionId: workflow.connection.id, path: "workflows/\(workflow.workflowId)/home")
        }()
        
        let tokenRefreshLink: String = {
            guard let workflow = entry.configuration.workflow else {
                return "n8n://refresh"
            }
            return "n8n://refresh?connectionId=\(workflow.connection.id)"
        }()
        
        if !entry.isSubscribed {
            SubscriptionRequiredView()
                .widgetURL(URL(string: deepLink))
        } else if entry.isTokenExpired {
            TokenExpiredView()
                .widgetURL(URL(string: tokenRefreshLink))
        } else {
            VStack(alignment: .leading, spacing: 20.0) {
                HStack(alignment: .center, spacing: 10.0) {
                    Image("AppIconImage")
                        .resizable()
                        .aspectRatio(contentMode: .fit)
                        .frame(width: 30.0, height: 30.0)
                        .clipShape(Circle())
                    
                    if let stats = entry.stats {
                        Text(stats.name)
                            .font(.system(size: 16, weight: .bold))
                            .foregroundStyle(Color("text"))
                            .lineLimit(1)
                            .truncationMode(.tail)
                    } else if entry.configuration.workflow != nil {
                        Text(entry.configuration.workflow?.name ?? "")
                            .font(.system(size: 16, weight: .bold))
                            .foregroundStyle(Color("text"))
                            .lineLimit(1)
                    } else {
                        VStack {
                            RoundedRectangle(cornerRadius: 8.0)
                                .fill(Color("bgLevel2"))
                                .frame(height: 10.0)
                        }
                    }
                    
                    Spacer()
                    
                    if let stats = entry.stats {
                        Text(stats.active ? "Active" : "Inactive")
                            .font(.system(size: 11, weight: .semibold))
                            .foregroundStyle(Color(stats.active ? "success" : "textMuted"))
                            .padding(.horizontal, 8)
                            .padding(.vertical, 4)
                            .background(Color(stats.active ? "success" : "textMuted").opacity(0.15))
                            .clipShape(Capsule())
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                
                HStack(alignment: .center, spacing: 0) {
                    Spacer()
                    MediumWorkflowStatsInfoItemView(
                        color: "success",
                        label: "Executions",
                        value: entry.stats.map { formatCompactCount($0.totalExecutions) } ?? "—",
                        icon: "doc.text"
                    )
                    Spacer()
                    MediumWorkflowStatsInfoItemView(
                        color: statusColor(entry.stats?.lastStatus),
                        label: statusLabel(entry.stats?.lastStatus),
                        value: formatRelativeTime(entry.stats?.lastExecutionAt) ?? "—",
                        icon: "clock"
                    )
                    Spacer()
                }
                .frame(maxWidth: .infinity, alignment: .center)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            .widgetURL(URL(string: deepLink))
        }
    }
}

struct MediumWorkflowStatsWidget: Widget {
    let kind: String = "MediumWorkflowStatsWidget"
    
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: kind, intent: MediumWorkflowStatsAppIntentConfiguration.self, provider: MediumWorkflowStatsProvider()) { entry in
            MediumWorkflowStatsEntryView(entry: entry)
                .containerBackground(for: .widget) {
                    Color("bgApp")
                }
        }
        .configurationDisplayName("Workflow Stats")
        .description("View execution count and last run status.")
        .supportedFamilies([.systemMedium])
    }
}

extension MediumWorkflowStatsAppIntentConfiguration {
    fileprivate static var preview: MediumWorkflowStatsAppIntentConfiguration {
        let intent = MediumWorkflowStatsAppIntentConfiguration()
        intent.workflow = .init(id: "1:abc123", name: "Email Campaign", workflowId: "abc123", connection: .init(id: "1", url: "https://n8n.example.com", email: "test@test.com", authToken: "token", browserId: "preview"))
        return intent
    }
}

#Preview(as: .systemMedium) {
    MediumWorkflowStatsWidget()
} timeline: {
    MediumWorkflowStatsEntry(date: .now, configuration: .preview, isSubscribed: true, isTokenExpired: false, stats: WorkflowStats(connectionId: "1", workflowId: "abc123", name: "Email Campaign", active: true, totalExecutions: 142, lastStatus: "success", lastExecutionAt: "2025-01-15T10:30:00Z"))
}
