import WidgetKit
import SwiftUI
import AppIntents

struct LargeWorkflowsListProvider: TimelineProvider {
    func placeholder(in context: Context) -> LargeWorkflowsListEntry {
        LargeWorkflowsListEntry(date: Date(), isSubscribed: true, isTokenExpired: false, workflows: [])
    }
    
    func getSnapshot(in context: Context, completion: @escaping (LargeWorkflowsListEntry) -> Void) {
        let entry = LargeWorkflowsListEntry(date: Date(), isSubscribed: true, isTokenExpired: false, workflows: [
            WorkflowStats(connectionId: "1", workflowId: "a", name: "Email Campaign", active: true, totalExecutions: 142, lastStatus: "success", lastExecutionAt: "2025-01-15T10:30:00Z"),
            WorkflowStats(connectionId: "1", workflowId: "b", name: "Data Sync", active: true, totalExecutions: 89, lastStatus: "error", lastExecutionAt: "2025-01-15T09:15:00Z"),
            WorkflowStats(connectionId: "1", workflowId: "c", name: "Slack Notifier", active: true, totalExecutions: 234, lastStatus: "success", lastExecutionAt: "2025-01-14T18:00:00Z")
        ])
        completion(entry)
    }
    
    func getTimeline(in context: Context, completion: @escaping (Timeline<LargeWorkflowsListEntry>) -> Void) {
        Task {
            var isSubscribed: Bool = false
            
            if let sharedDefaults = UserDefaults(suiteName: appGroupName) {
                isSubscribed = sharedDefaults.bool(forKey: isSubscribedKey)
            }
            
            let result = await fetchAllWorkflowsStats()
            
            let entry = LargeWorkflowsListEntry(date: Date(), isSubscribed: isSubscribed, isTokenExpired: result.isTokenExpired, workflows: result.workflows)
            let nextUpdate = Calendar.current.date(byAdding: .minute, value: 15, to: Date())!
            
            completion(Timeline(entries: [entry], policy: .after(nextUpdate)))
        }
    }
}

struct LargeWorkflowsListEntry: TimelineEntry {
    let date: Date
    let isSubscribed: Bool
    let isTokenExpired: Bool
    let workflows: [WorkflowStats]
}

func statusDotColor(_ status: String?) -> Color {
    switch status {
    case "success": return Color("success")
    case "error", "crashed": return Color("danger")
    case "running", "waiting", "new": return Color("warning")
    default: return Color("textMuted")
    }
}

struct LargeWorkflowsListEntryView: View {
    var entry: LargeWorkflowsListProvider.Entry
    
    var body: some View {
        let deepLink = getAppDeepLink(connectionId: nil, path: "")
        
        if !entry.isSubscribed {
            SubscriptionRequiredView()
                .widgetURL(URL(string: deepLink))
        } else if entry.isTokenExpired {
            TokenExpiredView()
                .widgetURL(URL(string: "n8n://refresh"))
        } else {
            VStack(alignment: .leading, spacing: 8) {
                HStack(spacing: 8) {
                    Image("AppIconImage")
                        .resizable()
                        .aspectRatio(contentMode: .fit)
                        .frame(width: 20.0, height: 20.0)
                        .clipShape(Circle())
                    
                    Text("Workflows")
                        .font(.system(size: 14, weight: .bold))
                        .foregroundStyle(Color("text"))
                        .lineLimit(1)
                    
                    Spacer()
                }
                
                if entry.workflows.isEmpty {
                    Spacer()
                    Text("No workflows found")
                        .font(.system(size: 14))
                        .foregroundStyle(Color("textMuted"))
                        .frame(maxWidth: .infinity, alignment: .center)
                    Spacer()
                } else {
                    HStack(alignment: .top, spacing: 4) {
                        Text("Workflow")
                            .font(.system(size: 12, weight: .bold))
                            .foregroundStyle(Color("textMuted"))
                        
                        Spacer()
                        
                        Text("Status")
                            .font(.system(size: 12, weight: .bold))
                            .foregroundStyle(Color("textMuted"))
                            .frame(width: 40, alignment: .center)
                        
                        Text("Last run")
                            .font(.system(size: 12, weight: .bold))
                            .foregroundStyle(Color("textMuted"))
                            .frame(width: 60, alignment: .trailing)
                    }
                    .padding(.bottom, 4)
                    
                    ForEach(Array(entry.workflows.prefix(6).enumerated()), id: \.offset) { _, workflow in
                        Link(destination: URL(string: getAppDeepLink(connectionId: workflow.connectionId, path: "workflows/\(workflow.workflowId)/home"))!) {
                            HStack(spacing: 4) {
                                Text(workflow.name)
                                    .font(.system(size: 14, weight: .regular))
                                    .foregroundStyle(Color("text"))
                                    .lineLimit(1)
                                    .truncationMode(.tail)
                                
                                Spacer()
                                
                                Circle()
                                    .fill(statusDotColor(workflow.lastStatus))
                                    .frame(width: 8, height: 8)
                                    .frame(width: 40, alignment: .center)
                                
                                Text(formatRelativeTime(workflow.lastExecutionAt) ?? "—")
                                    .font(.system(size: 13, weight: .regular))
                                    .foregroundStyle(Color("textMuted"))
                                    .frame(width: 60, alignment: .trailing)
                            }
                            .padding(.vertical, 3)
                        }
                    }
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            .widgetURL(URL(string: deepLink))
        }
    }
}

struct LargeWorkflowsListWidget: Widget {
    let kind: String = "LargeWorkflowsListWidget"
    
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: LargeWorkflowsListProvider()) { entry in
            LargeWorkflowsListEntryView(entry: entry)
                .containerBackground(for: .widget) {
                    Color("bgApp")
                }
        }
        .configurationDisplayName("Recent Workflows")
        .description("View your workflows sorted by most recently executed.")
        .supportedFamilies([.systemLarge])
    }
}

#Preview(as: .systemLarge) {
    LargeWorkflowsListWidget()
} timeline: {
    LargeWorkflowsListEntry(date: .now, isSubscribed: true, isTokenExpired: false, workflows: [
        WorkflowStats(connectionId: "1", workflowId: "a", name: "Email Campaign", active: true, totalExecutions: 142, lastStatus: "success", lastExecutionAt: "2025-01-15T10:30:00Z"),
        WorkflowStats(connectionId: "1", workflowId: "b", name: "Data Sync", active: true, totalExecutions: 89, lastStatus: "error", lastExecutionAt: "2025-01-15T09:15:00Z"),
        WorkflowStats(connectionId: "1", workflowId: "c", name: "Slack Notifier", active: false, totalExecutions: 234, lastStatus: "success", lastExecutionAt: "2025-01-14T18:00:00Z"),
        WorkflowStats(connectionId: "1", workflowId: "d", name: "Weekly Report", active: true, totalExecutions: 52, lastStatus: "success", lastExecutionAt: "2025-01-13T06:00:00Z")
    ])
}
