package com.n8n.mobile

import android.content.Context
import android.content.Intent
import android.util.Log
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetManager
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.state.updateAppWidgetState
import androidx.glance.state.PreferencesGlanceStateDefinition
import com.google.gson.Gson
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

private const val TAG = "LargeListReceiver"

class LargeWorkflowsListWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = LargeWorkflowsListWidget()

    companion object {
        val isSubscribedValueKey = booleanPreferencesKey("isSubscribed")
        val isTokenExpiredKey = booleanPreferencesKey("isTokenExpired")
        val workflowsKey = stringPreferencesKey("workflows")
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)

        if (intent.action == "android.appwidget.action.APPWIDGET_UPDATE") {
            CoroutineScope(Dispatchers.IO).launch {
                val sharedPrefs = context.getSharedPreferences(APP_GROUP_NAME, Context.MODE_PRIVATE)
                val isSubscribed = sharedPrefs.getBoolean(IS_SUBSCRIBED_KEY, false)
                val glanceIds = GlanceAppWidgetManager(context).getGlanceIds(LargeWorkflowsListWidget::class.java)

                var workflows: List<WorkflowStats> = emptyList()
                var isTokenExpired = false

                try {
                    val result = fetchAllWorkflowsStats(context)
                    workflows = result.first
                    isTokenExpired = result.second
                } catch (e: Exception) {
                    Log.e(TAG, "Error fetching all workflows: ${e.message}")
                }

                glanceIds.forEach { glanceId ->
                    updateAppWidgetState(
                        context = context,
                        definition = PreferencesGlanceStateDefinition,
                        glanceId = glanceId
                    ) { prefs ->
                        prefs.toMutablePreferences().apply {
                            this[isSubscribedValueKey] = isSubscribed
                            this[isTokenExpiredKey] = isTokenExpired
                            this[workflowsKey] = Gson().toJson(workflows)
                        }
                    }

                    glanceAppWidget.update(context, glanceId)
                }
            }
        }
    }
}
