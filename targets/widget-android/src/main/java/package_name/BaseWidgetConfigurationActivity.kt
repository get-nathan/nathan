package com.n8n.mobile

import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.util.Log
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.google.gson.Gson
import kotlinx.coroutines.launch

private const val TAG = "N8nWidgetConfig"

abstract class BaseWidgetConfigurationActivity : ComponentActivity() {

    protected abstract val widgetTitle: String
    protected abstract val widgetDescription: String

    protected var appWidgetId = AppWidgetManager.INVALID_APPWIDGET_ID

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        setResult(RESULT_CANCELED)

        appWidgetId = intent?.extras?.getInt(
            AppWidgetManager.EXTRA_APPWIDGET_ID,
            AppWidgetManager.INVALID_APPWIDGET_ID
        ) ?: AppWidgetManager.INVALID_APPWIDGET_ID

        if (appWidgetId == AppWidgetManager.INVALID_APPWIDGET_ID) {
            finish()
            return
        }

        val prefs = getSharedPreferences(APP_GROUP_NAME, Context.MODE_PRIVATE)
        val rawConnections = prefs.getString(CONNECTIONS_KEY, "[]")
        val connections = Gson().fromJson(rawConnections, Array<Connection>::class.java)?.filter {
            !it.id.isNullOrEmpty() && !it.authToken.isNullOrEmpty()
        } ?: emptyList()

        Log.d(TAG, "Found ${connections.size} connections")

        setContent {
            NathanMaterialTheme {
                WorkflowConfigurationScreen(
                    widgetTitle = widgetTitle,
                    widgetDescription = widgetDescription,
                    connections = connections,
                    onWorkflowSelected = { workflow -> onWorkflowSelected(workflow) },
                    onCancel = { finish() }
                )
            }
        }
    }

    protected abstract fun onWorkflowSelected(workflow: WorkflowListItem)

    protected fun finishWithResult() {
        val resultValue = Intent().apply {
            putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)
        }
        setResult(RESULT_OK, resultValue)

        val intent = Intent(AppWidgetManager.ACTION_APPWIDGET_UPDATE).apply {
            putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, intArrayOf(appWidgetId))
        }
        sendBroadcast(intent)

        finish()
    }
}

@Composable
fun WorkflowConfigurationScreen(
    widgetTitle: String,
    widgetDescription: String,
    connections: List<Connection>,
    onWorkflowSelected: (WorkflowListItem) -> Unit,
    onCancel: () -> Unit
) {
    var workflows by remember { mutableStateOf<List<WorkflowListItem>>(emptyList()) }
    var isLoading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(Unit) {
        scope.launch {
            try {
                workflows = fetchWorkflowsFromConnections(connections)
                isLoading = false
            } catch (e: Exception) {
                Log.e(TAG, "Error fetching workflows: ${e.message}", e)
                error = e.message
                isLoading = false
            }
        }
    }

    Surface(
        modifier = Modifier.fillMaxSize(),
        color = MaterialTheme.colorScheme.background
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(16.dp)
        ) {
            Text(
                text = "Configure $widgetTitle",
                fontSize = 24.sp,
                fontWeight = FontWeight.Bold,
                color = Color.White
            )

            Spacer(modifier = Modifier.height(8.dp))

            Text(
                text = widgetDescription,
                fontSize = 14.sp,
                color = Color(0xFFA49B8F)
            )

            Spacer(modifier = Modifier.height(24.dp))

            when {
                connections.isEmpty() -> {
                    Box(
                        modifier = Modifier.fillMaxSize(),
                        contentAlignment = Alignment.Center
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text(
                                text = "Unauthorized",
                                color = Color(0xFFE34562),
                                fontWeight = FontWeight.Bold
                            )
                            Spacer(modifier = Modifier.height(8.dp))
                            Text(
                                text = "Open the app to connect your account",
                                color = Color(0xFFA49B8F),
                                fontSize = 12.sp
                            )
                        }
                    }
                }
                isLoading -> {
                    Box(
                        modifier = Modifier.fillMaxSize(),
                        contentAlignment = Alignment.Center
                    ) {
                        CircularProgressIndicator(color = Color(0xFF5499E8))
                    }
                }
                error != null -> {
                    Box(
                        modifier = Modifier.fillMaxSize(),
                        contentAlignment = Alignment.Center
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text(
                                text = "Error loading workflows",
                                color = Color(0xFFE34562),
                                fontWeight = FontWeight.Bold
                            )
                            Spacer(modifier = Modifier.height(8.dp))
                            Text(
                                text = error ?: "Unknown error",
                                color = Color(0xFFA49B8F),
                                fontSize = 12.sp
                            )
                            Spacer(modifier = Modifier.height(16.dp))
                            Button(onClick = onCancel) {
                                Text("Cancel")
                            }
                        }
                    }
                }
                workflows.isEmpty() -> {
                    Box(
                        modifier = Modifier.fillMaxSize(),
                        contentAlignment = Alignment.Center
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text(
                                text = "No workflows found",
                                color = Color.White,
                                fontWeight = FontWeight.Bold
                            )
                            Spacer(modifier = Modifier.height(8.dp))
                            Text(
                                text = "Please add a connection in the app first",
                                color = Color(0xFFA49B8F),
                                fontSize = 12.sp
                            )
                            Spacer(modifier = Modifier.height(16.dp))
                            Button(onClick = onCancel) {
                                Text("Cancel")
                            }
                        }
                    }
                }
                else -> {
                    Text(
                        text = "Select a workflow:",
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color.White
                    )

                    Spacer(modifier = Modifier.height(12.dp))

                    LazyColumn(
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        items(workflows) { workflow ->
                            WorkflowListItemView(
                                workflow = workflow,
                                onClick = { onWorkflowSelected(workflow) }
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun WorkflowListItemView(workflow: WorkflowListItem, onClick: () -> Unit) {
    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick),
        color = Color(0xFF26282A),
        shape = MaterialTheme.shapes.medium
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = workflow.name,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color.White
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = workflow.connection.email ?: "",
                    fontSize = 12.sp,
                    color = Color(0xFFA49B8F)
                )
            }
        }
    }
}

private suspend fun fetchWorkflowsFromConnections(connections: List<Connection>): List<WorkflowListItem> {
    val allWorkflows = mutableListOf<WorkflowListItem>()

    for (connection in connections) {
        try {
            val workflows = fetchWorkflows(connection)
            Log.d(TAG, "Found ${workflows.size} workflows for connection ${connection.id}")

            allWorkflows.addAll(workflows.map { workflow ->
                WorkflowListItem(
                    id = "${connection.id}:${workflow.id}",
                    name = workflow.name,
                    workflowId = workflow.id,
                    connection = connection
                )
            })
        } catch (e: Exception) {
            Log.e(TAG, "Error fetching for connection ${connection.id}: ${e.message}", e)
        }
    }

    return allWorkflows
}
