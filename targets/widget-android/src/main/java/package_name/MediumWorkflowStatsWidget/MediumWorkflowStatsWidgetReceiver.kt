package com.n8n.mobile

import android.content.Context
import android.content.Intent
import android.util.Log
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.glance.GlanceId
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetManager
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.state.updateAppWidgetState
import androidx.glance.state.PreferencesGlanceStateDefinition
import com.google.gson.Gson
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

private const val TAG = "MediumStatsReceiver"

class MediumWorkflowStatsWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = MediumWorkflowStatsWidget()

    companion object {
        val selectedWorkflowKey = stringPreferencesKey("selectedWorkflow")
        val isSubscribedValueKey = booleanPreferencesKey("isSubscribed")
        val isTokenExpiredKey = booleanPreferencesKey("isTokenExpired")
        val statsKey = stringPreferencesKey("stats")
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)

        if (intent.action == "android.appwidget.action.APPWIDGET_UPDATE") {
            CoroutineScope(Dispatchers.IO).launch {
                val sharedPrefs = context.getSharedPreferences(APP_GROUP_NAME, Context.MODE_PRIVATE)
                val glanceIds = GlanceAppWidgetManager(context).getGlanceIds(MediumWorkflowStatsWidget::class.java)

                glanceIds.forEach { glanceId ->
                    refreshStats(context, glanceId, sharedPrefs)
                }
            }
        }
    }

    private suspend fun refreshStats(
        context: Context,
        glanceId: GlanceId,
        sharedPrefs: android.content.SharedPreferences
    ) {
        val currentState = androidx.glance.appwidget.state.getAppWidgetState(
            context,
            PreferencesGlanceStateDefinition,
            glanceId
        )

        val rawWorkflow = currentState[selectedWorkflowKey] ?: return
        val workflow = Gson().fromJson(rawWorkflow, WorkflowListItem::class.java) ?: return
        val isSubscribed = sharedPrefs.getBoolean(IS_SUBSCRIBED_KEY, false)

        var stats: WorkflowStats? = null
        var isTokenExpired = false

        try {
            val n8nWorkflow = N8nWorkflow(
                id = workflow.workflowId,
                name = workflow.name,
                active = true,
                updatedAt = ""
            )
            stats = fetchWorkflowStats(workflow.connection, n8nWorkflow)
        } catch (e: Exception) {
            Log.e(TAG, "Error fetching stats: ${e.message}")
            if (e.message?.contains("401") == true || e.message?.contains("403") == true) {
                isTokenExpired = true
            }
        }

        updateAppWidgetState(
            context = context,
            definition = PreferencesGlanceStateDefinition,
            glanceId = glanceId
        ) { prefs ->
            prefs.toMutablePreferences().apply {
                this[isSubscribedValueKey] = isSubscribed
                this[isTokenExpiredKey] = isTokenExpired
                if (stats != null) {
                    this[statsKey] = Gson().toJson(stats)
                }
            }
        }

        glanceAppWidget.update(context, glanceId)
    }

    fun onWorkflowSelected(context: Context, glanceId: GlanceId, workflow: WorkflowListItem?, isSubscribed: Boolean) {
        if (workflow == null) return

        CoroutineScope(Dispatchers.IO).launch {
            var stats: WorkflowStats? = null
            var isTokenExpired = false

            try {
                val n8nWorkflow = N8nWorkflow(
                    id = workflow.workflowId,
                    name = workflow.name,
                    active = true,
                    updatedAt = ""
                )
                stats = fetchWorkflowStats(workflow.connection, n8nWorkflow)
            } catch (e: Exception) {
                Log.e(TAG, "Error fetching initial stats: ${e.message}")
                if (e.message?.contains("401") == true || e.message?.contains("403") == true) {
                    isTokenExpired = true
                }
            }

            updateAppWidgetState(
                context = context,
                definition = PreferencesGlanceStateDefinition,
                glanceId = glanceId
            ) { prefs ->
                prefs.toMutablePreferences().apply {
                    this[selectedWorkflowKey] = Gson().toJson(workflow)
                    this[isSubscribedValueKey] = isSubscribed
                    this[isTokenExpiredKey] = isTokenExpired
                    if (stats != null) {
                        this[statsKey] = Gson().toJson(stats)
                    }
                }
            }

            glanceAppWidget.update(context, glanceId)
        }
    }
}
