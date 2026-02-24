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
import com.google.gson.reflect.TypeToken

class LargeWorkflowsListWidget : GlanceAppWidget() {

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        provideContent {
            NathanGlanceTheme {
                LargeWorkflowsListContent()
            }
        }
    }
}

@Composable
fun LargeWorkflowsListContent() {
    val state = currentState<Preferences>()
    val isSubscribed = state[LargeWorkflowsListWidgetReceiver.isSubscribedValueKey] ?: false
    val isTokenExpired = state[LargeWorkflowsListWidgetReceiver.isTokenExpiredKey] ?: false
    val workflowsJson = state[LargeWorkflowsListWidgetReceiver.workflowsKey]

    val workflows: List<WorkflowStats> = workflowsJson?.let {
        val type = object : TypeToken<List<WorkflowStats>>() {}.type
        Gson().fromJson(it, type)
    } ?: emptyList()

    val context = LocalContext.current
    val deepLink = getAppDeepLink(context, null, "")

    Box(
        modifier = GlanceModifier
            .fillMaxSize()
            .background(GlanceTheme.colors.background)
            .padding(16.dp)
            .clickable {
                val link = if (isTokenExpired) "n8n://refresh" else deepLink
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
                // Header
                Row(
                    modifier = GlanceModifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Box(
                        modifier = GlanceModifier
                            .size(20.dp)
                            .background(GlanceTheme.colors.primary),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = "n8n",
                            style = TextStyle(
                                fontSize = 7.sp,
                                fontWeight = FontWeight.Bold,
                                color = GlanceTheme.colors.onSurface
                            )
                        )
                    }

                    Spacer(modifier = GlanceModifier.width(8.dp))

                    Text(
                        text = "Workflows",
                        style = TextStyle(
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                            color = GlanceTheme.colors.onSurface
                        )
                    )
                }

                Spacer(modifier = GlanceModifier.height(8.dp))

                if (workflows.isEmpty()) {
                    Box(
                        modifier = GlanceModifier.fillMaxSize(),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = "No workflows found",
                            style = TextStyle(
                                fontSize = 14.sp,
                                color = androidx.glance.unit.ColorProvider(android.graphics.Color.parseColor("#A49B8F"))
                            )
                        )
                    }
                } else {
                    // Table header
                    Row(
                        modifier = GlanceModifier.fillMaxWidth().padding(bottom = 4.dp)
                    ) {
                        Text(
                            text = "Workflow",
                            style = TextStyle(
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                                color = androidx.glance.unit.ColorProvider(android.graphics.Color.parseColor("#A49B8F"))
                            ),
                            modifier = GlanceModifier.defaultWeight()
                        )

                        Text(
                            text = "Status",
                            style = TextStyle(
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                                color = androidx.glance.unit.ColorProvider(android.graphics.Color.parseColor("#A49B8F")),
                                textAlign = TextAlign.Center
                            ),
                            modifier = GlanceModifier.width(50.dp)
                        )

                        Text(
                            text = "Last run",
                            style = TextStyle(
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                                color = androidx.glance.unit.ColorProvider(android.graphics.Color.parseColor("#A49B8F")),
                                textAlign = TextAlign.End
                            ),
                            modifier = GlanceModifier.width(60.dp)
                        )
                    }

                    // Workflow rows (max 6)
                    workflows.take(6).forEach { workflow ->
                        Row(
                            modifier = GlanceModifier
                                .fillMaxWidth()
                                .padding(vertical = 3.dp)
                                .clickable {
                                    val wfDeepLink = getAppDeepLink(
                                        context,
                                        workflow.connectionId,
                                        "workflows/${workflow.workflowId}/home"
                                    )
                                    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(wfDeepLink))
                                    intent.flags = Intent.FLAG_ACTIVITY_NEW_TASK
                                    context.startActivity(intent)
                                },
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = workflow.name,
                                style = TextStyle(
                                    fontSize = 14.sp,
                                    color = GlanceTheme.colors.onSurface
                                ),
                                maxLines = 1,
                                modifier = GlanceModifier.defaultWeight()
                            )

                            // Status dot
                            Box(
                                modifier = GlanceModifier
                                    .width(50.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Box(
                                    modifier = GlanceModifier
                                        .size(8.dp)
                                        .background(statusDotGlanceColor(workflow.lastStatus))
                                ) { }
                            }

                            Text(
                                text = formatRelativeTime(workflow.lastExecutionAt) ?: "—",
                                style = TextStyle(
                                    fontSize = 13.sp,
                                    color = androidx.glance.unit.ColorProvider(android.graphics.Color.parseColor("#A49B8F")),
                                    textAlign = TextAlign.End
                                ),
                                modifier = GlanceModifier.width(60.dp)
                            )
                        }
                    }
                }
            }
        }
    }
}

private fun statusDotGlanceColor(status: String?): androidx.glance.unit.ColorProvider {
    val color = when (status) {
        "success" -> "#32AD84"
        "error", "crashed" -> "#E34562"
        "running", "waiting", "new" -> "#FF944D"
        else -> "#A49B8F"
    }
    return androidx.glance.unit.ColorProvider(android.graphics.Color.parseColor(color))
}
