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
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.height
import androidx.glance.layout.size
import androidx.glance.layout.padding
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextAlign
import androidx.glance.text.TextStyle
import androidx.glance.currentState
import androidx.datastore.preferences.core.Preferences
import com.google.gson.Gson

class SmallWorkflowShortcutWidget : GlanceAppWidget() {

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        provideContent {
            NathanGlanceTheme {
                SmallWorkflowShortcutContent()
            }
        }
    }
}

@Composable
fun SmallWorkflowShortcutContent() {
    val state = currentState<Preferences>()
    val rawWorkflow = state[SmallWorkflowShortcutWidgetReceiver.selectedWorkflowKey]
    val isSubscribed = state[SmallWorkflowShortcutWidgetReceiver.isSubscribedValueKey] ?: false
    val workflow = rawWorkflow?.let { Gson().fromJson(it, WorkflowListItem::class.java) }

    val context = LocalContext.current
    val deepLink = if (workflow != null) {
        getAppDeepLink(context, workflow.connection.id, "workflows/${workflow.workflowId}/home")
    } else {
        getAppDeepLink(context, null, "")
    }

    Box(
        modifier = GlanceModifier
            .fillMaxSize()
            .background(GlanceTheme.colors.background)
            .padding(16.dp)
            .clickable {
                val intent = Intent(Intent.ACTION_VIEW, Uri.parse(deepLink))
                intent.flags = Intent.FLAG_ACTIVITY_NEW_TASK
                context.startActivity(intent)
            },
        contentAlignment = Alignment.Center
    ) {
        if (!isSubscribed) {
            SubscriptionRequiredView()
        } else {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                modifier = GlanceModifier.fillMaxSize()
            ) {
                Spacer(modifier = GlanceModifier.height(8.dp))

                Box(
                    modifier = GlanceModifier
                        .size(75.dp)
                        .background(GlanceTheme.colors.primary),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = "n8n",
                        style = TextStyle(
                            fontSize = 24.sp,
                            fontWeight = FontWeight.Bold,
                            color = GlanceTheme.colors.onSurface
                        )
                    )
                }

                Spacer(modifier = GlanceModifier.height(10.dp))

                if (workflow != null) {
                    Text(
                        text = workflow.name,
                        style = TextStyle(
                            fontSize = 16.sp,
                            fontWeight = FontWeight.Bold,
                            color = GlanceTheme.colors.onSurface,
                            textAlign = TextAlign.Center
                        ),
                        maxLines = 2
                    )
                } else {
                    Box(
                        modifier = GlanceModifier
                            .size(120.dp, 10.dp)
                            .background(androidx.glance.unit.ColorProvider(android.graphics.Color.parseColor("#26282A")))
                    ) { }
                }
            }
        }
    }
}
