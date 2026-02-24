package com.n8n.mobile

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.GlanceTheme
import androidx.glance.LocalContext
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextAlign
import androidx.glance.text.TextStyle
import androidx.glance.currentState
import androidx.datastore.preferences.core.Preferences
import com.google.gson.Gson

class MediumWorkflowStatsWidget : GlanceAppWidget() {

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        provideContent {
            NathanGlanceTheme {
                MediumWorkflowStatsContent()
            }
        }
    }
}

@Composable
fun MediumWorkflowStatsContent() {
    val state = currentState<Preferences>()
    val rawWorkflow = state[MediumWorkflowStatsWidgetReceiver.selectedWorkflowKey]
    val isSubscribed = state[MediumWorkflowStatsWidgetReceiver.isSubscribedValueKey] ?: false
    val isTokenExpired = state[MediumWorkflowStatsWidgetReceiver.isTokenExpiredKey] ?: false
    val statsJson = state[MediumWorkflowStatsWidgetReceiver.statsKey]
    val workflow = rawWorkflow?.let { Gson().fromJson(it, WorkflowListItem::class.java) }
    val stats = statsJson?.let { Gson().fromJson(it, WorkflowStats::class.java) }

    val context = LocalContext.current
    val deepLink = if (workflow != null) {
        getAppDeepLink(context, workflow.connection.id, "workflows/${workflow.workflowId}/home")
    } else {
        getAppDeepLink(context, null, "")
    }

    val tokenRefreshLink = if (workflow != null) {
        "n8n://refresh?connectionId=${workflow.connection.id}"
    } else {
        "n8n://refresh"
    }

    Box(
        modifier = GlanceModifier
            .fillMaxSize()
            .background(GlanceTheme.colors.background)
            .padding(16.dp)
            .clickable {
                val link = if (isTokenExpired) tokenRefreshLink else deepLink
                val intent = Intent(Intent.ACTION_VIEW, Uri.parse(link))
                intent.flags = Intent.FLAG_ACTIVITY_NEW_TASK
                context.startActivity(intent)
            },
        contentAlignment = Alignment.TopStart
    ) {
        if (!isSubscribed) {
            SubscriptionRequiredView()
        } else if (isTokenExpired) {
            TokenExpiredView()
        } else {
            Column(
                modifier = GlanceModifier.fillMaxSize()
            ) {
                // Header row: icon + name + active badge
                Row(
                    modifier = GlanceModifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Box(
                        modifier = GlanceModifier
                            .size(30.dp)
                            .background(GlanceTheme.colors.primary),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = "n8n",
                            style = TextStyle(
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold,
                                color = GlanceTheme.colors.onSurface
                            )
                        )
                    }

                    Spacer(modifier = GlanceModifier.width(10.dp))

                    if (stats != null) {
                        Text(
                            text = stats.name,
                            style = TextStyle(
                                fontSize = 16.sp,
                                fontWeight = FontWeight.Bold,
                                color = GlanceTheme.colors.onSurface
                            ),
                            maxLines = 1
                        )
                    } else if (workflow != null) {
                        Text(
                            text = workflow.name,
                            style = TextStyle(
                                fontSize = 16.sp,
                                fontWeight = FontWeight.Bold,
                                color = GlanceTheme.colors.onSurface
                            ),
                            maxLines = 1
                        )
                    } else {
                        Box(
                            modifier = GlanceModifier
                                .size(100.dp, 10.dp)
                                .background(androidx.glance.unit.ColorProvider(android.graphics.Color.parseColor("#26282A")))
                        ) { }
                    }
                }

                Spacer(modifier = GlanceModifier.height(20.dp))

                // Stats row: executions + last status
                Row(
                    modifier = GlanceModifier.fillMaxWidth(),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    // Executions column
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Text(
                            text = stats?.let { formatCompactCount(it.totalExecutions) } ?: "—",
                            style = TextStyle(
                                fontSize = 28.sp,
                                fontWeight = FontWeight.Bold,
                                color = GlanceTheme.colors.onSurface
                            )
                        )
                        Spacer(modifier = GlanceModifier.height(4.dp))
                        Text(
                            text = "Executions",
                            style = TextStyle(
                                fontSize = 14.sp,
                                fontWeight = FontWeight.Bold,
                                color = androidx.glance.unit.ColorProvider(android.graphics.Color.parseColor("#32AD84"))
                            )
                        )
                    }

                    Spacer(modifier = GlanceModifier.width(40.dp))

                    // Last status column
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Text(
                            text = formatRelativeTime(stats?.lastExecutionAt) ?: "—",
                            style = TextStyle(
                                fontSize = 28.sp,
                                fontWeight = FontWeight.Bold,
                                color = GlanceTheme.colors.onSurface
                            )
                        )
                        Spacer(modifier = GlanceModifier.height(4.dp))
                        Text(
                            text = statusLabel(stats?.lastStatus),
                            style = TextStyle(
                                fontSize = 14.sp,
                                fontWeight = FontWeight.Bold,
                                color = statusGlanceColor(stats?.lastStatus)
                            )
                        )
                    }
                }
            }
        }
    }
}

private fun statusGlanceColor(status: String?): androidx.glance.unit.ColorProvider {
    val color = when (status) {
        "success" -> "#32AD84"
        "error", "crashed" -> "#E34562"
        "running", "waiting", "new" -> "#FF944D"
        else -> "#A49B8F"
    }
    return androidx.glance.unit.ColorProvider(android.graphics.Color.parseColor(color))
}
