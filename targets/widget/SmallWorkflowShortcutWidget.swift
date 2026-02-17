import WidgetKit
import SwiftUI
import AppIntents

struct SmallWorkflowShortcutAppIntentConfiguration: WidgetConfigurationIntent {
    static var title: LocalizedStringResource { "Workflow" }
    static var description: IntentDescription { "Select your workflow." }
    
    @Parameter(title: "Workflow")
    var workflow: WorkflowListItem?
}

struct SmallWorkflowShortcutProvider: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> SmallWorkflowShortcutEntry {
        SmallWorkflowShortcutEntry(date: Date(), configuration: SmallWorkflowShortcutAppIntentConfiguration(), isSubscribed: true, workflowTitle: nil)
    }
    
    func snapshot(for configuration: SmallWorkflowShortcutAppIntentConfiguration, in context: Context) async -> SmallWorkflowShortcutEntry {
        SmallWorkflowShortcutEntry(date: Date(), configuration: configuration, isSubscribed: true, workflowTitle: configuration.workflow?.name)
    }
    
    func timeline(for configuration: SmallWorkflowShortcutAppIntentConfiguration, in context: Context) async -> Timeline<SmallWorkflowShortcutEntry> {
        var isSubscribed: Bool = false
        var workflowTitle: String? = nil
        
        if let sharedDefaults = UserDefaults(suiteName: appGroupName) {
            isSubscribed = sharedDefaults.bool(forKey: isSubscribedKey)
        }
        
        if let workflow = configuration.workflow {
            workflowTitle = workflow.name
        }
        
        let entry = SmallWorkflowShortcutEntry(date: Date(), configuration: configuration, isSubscribed: isSubscribed, workflowTitle: workflowTitle)
        
        return Timeline(entries: [entry], policy: .never)
    }
}

struct SmallWorkflowShortcutEntry: TimelineEntry {
    let date: Date
    let configuration: SmallWorkflowShortcutAppIntentConfiguration
    let isSubscribed: Bool
    let workflowTitle: String?
}

struct SmallWorkflowShortcutEntryView: View {
    var entry: SmallWorkflowShortcutProvider.Entry
    
    var body: some View {
        let deepLink: String = {
            guard let workflow = entry.configuration.workflow else {
                return "n8n://"
            }
            return getAppDeepLink(connectionId: workflow.connection.id, path: "workflows/\(workflow.workflowId)/home")
        }()
        
        if !entry.isSubscribed {
            SubscriptionRequiredView()
                .widgetURL(URL(string: deepLink))
        } else {
            VStack(alignment: .center, spacing: 10.0) {
                Image("AppIconImage")
                    .resizable()
                    .aspectRatio(contentMode: .fit)
                    .frame(width: 75.0, height: 75.0)
                    .clipShape(Circle())
                
                if let title = entry.workflowTitle {
                    Text(title)
                        .font(.system(size: 16, weight: .bold))
                        .foregroundStyle(Color("text"))
                        .multilineTextAlignment(.center)
                        .lineLimit(2)
                        .truncationMode(.tail)
                } else {
                    VStack {
                        RoundedRectangle(cornerRadius: 8.0)
                            .fill(Color("bgLevel2"))
                            .frame(height: 10.0)
                        RoundedRectangle(cornerRadius: 8.0)
                            .fill(Color("bgLevel2"))
                            .frame(width: 50.0, height: 10.0)
                    }
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .widgetURL(URL(string: deepLink))
        }
    }
}

struct SmallWorkflowShortcutWidget: Widget {
    let kind: String = "SmallWorkflowShortcutWidget"
    
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: kind, intent: SmallWorkflowShortcutAppIntentConfiguration.self, provider: SmallWorkflowShortcutProvider()) { entry in
            SmallWorkflowShortcutEntryView(entry: entry)
                .containerBackground(for: .widget) {
                    Color("bgApp")
                }
        }
        .configurationDisplayName("Workflow Shortcut")
        .description("Quickly open a workflow.")
        .supportedFamilies([.systemSmall])
    }
}

extension SmallWorkflowShortcutAppIntentConfiguration {
    fileprivate static var preview: SmallWorkflowShortcutAppIntentConfiguration {
        let intent = SmallWorkflowShortcutAppIntentConfiguration()
        intent.workflow = .init(id: "1:abc123", name: "Email Campaign", workflowId: "abc123", connection: .init(id: "1", url: "https://n8n.example.com", email: "test@test.com", authToken: "token", browserId: "preview"))
        return intent
    }
}

#Preview(as: .systemSmall) {
    SmallWorkflowShortcutWidget()
} timeline: {
    SmallWorkflowShortcutEntry(date: .now, configuration: .preview, isSubscribed: true, workflowTitle: "Email Campaign Workflow")
}
