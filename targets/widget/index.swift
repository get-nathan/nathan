import WidgetKit
import SwiftUI

@main
struct exportWidgets: WidgetBundle {
    var body: some Widget {
        SmallWorkflowShortcutWidget()
        MediumWorkflowStatsWidget()
        LargeWorkflowsListWidget()
    }
}
