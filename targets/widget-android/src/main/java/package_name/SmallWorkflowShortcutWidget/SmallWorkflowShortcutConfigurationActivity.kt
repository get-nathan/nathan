package com.n8n.mobile

import android.content.Context
import androidx.glance.appwidget.GlanceAppWidgetManager
import com.google.gson.Gson

class SmallWorkflowShortcutConfigurationActivity : BaseWidgetConfigurationActivity() {

    override val widgetTitle = "Workflow Shortcut"
    override val widgetDescription = "Quickly open a workflow"

    override fun onWorkflowSelected(workflow: WorkflowListItem) {
        val prefs = getSharedPreferences(APP_GROUP_NAME, Context.MODE_PRIVATE)
        val isSubscribed = prefs.getBoolean(IS_SUBSCRIBED_KEY, false)
        val glanceId = GlanceAppWidgetManager(applicationContext).getGlanceIdBy(appWidgetId)

        SmallWorkflowShortcutWidgetReceiver().onWorkflowSelected(
            applicationContext,
            glanceId,
            workflow,
            isSubscribed
        )

        finishWithResult()
    }
}
