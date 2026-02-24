package com.n8n.mobile

import android.content.Context
import androidx.glance.appwidget.GlanceAppWidgetManager

class MediumWorkflowStatsConfigurationActivity : BaseWidgetConfigurationActivity() {

    override val widgetTitle = "Workflow Stats"
    override val widgetDescription = "View execution count and last run status"

    override fun onWorkflowSelected(workflow: WorkflowListItem) {
        val prefs = getSharedPreferences(APP_GROUP_NAME, Context.MODE_PRIVATE)
        val isSubscribed = prefs.getBoolean(IS_SUBSCRIBED_KEY, false)
        val glanceId = GlanceAppWidgetManager(applicationContext).getGlanceIdBy(appWidgetId)

        MediumWorkflowStatsWidgetReceiver().onWorkflowSelected(
            applicationContext,
            glanceId,
            workflow,
            isSubscribed
        )

        finishWithResult()
    }
}
