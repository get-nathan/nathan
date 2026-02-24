package com.n8n.mobile

import android.content.Context
import android.util.Log
import com.google.gson.Gson
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope

private const val TAG = "N8nWidgetApi"

suspend fun fetchWorkflows(connection: Connection): List<N8nWorkflow> {
    val params = FetchParams(
        method = HTTPMethod.GET,
        url = "/rest/workflows",
        connection = connection
    )
    val response: WorkflowsResponse = httpRequest(params)
    return response.data
}

suspend fun fetchRecentExecutions(
    connection: Connection,
    workflowId: String? = null,
    limit: Int = 10
): ExecutionsResponse {
    var url = "/rest/executions?limit=$limit"

    if (workflowId != null) {
        val filterJson = """{"workflowId":"$workflowId"}"""
        val encoded = java.net.URLEncoder.encode(filterJson, "UTF-8")
        url += "&filter=$encoded"
    }

    val params = FetchParams(
        method = HTTPMethod.GET,
        url = url,
        connection = connection
    )
    val response: DataWrapper<ExecutionsResponse> = httpRequest(params)
    return response.data
}

suspend fun fetchWorkflowStats(connection: Connection, workflow: N8nWorkflow): WorkflowStats {
    val executions = fetchRecentExecutions(connection, workflow.id, 1)
    val lastExecution = executions.results.firstOrNull()

    return WorkflowStats(
        connectionId = connection.id ?: "",
        workflowId = workflow.id,
        name = workflow.name,
        active = workflow.active,
        totalExecutions = executions.count,
        lastStatus = lastExecution?.status,
        lastExecutionAt = lastExecution?.stoppedAt ?: lastExecution?.startedAt
    )
}

suspend fun fetchAllWorkflowsWithStats(
    connection: Connection,
    limit: Int = 20
): List<WorkflowStats> = coroutineScope {
    val workflows = fetchWorkflows(connection)
    val limitedWorkflows = workflows.take(limit)

    val stats = limitedWorkflows.map { workflow ->
        async {
            try {
                fetchWorkflowStats(connection, workflow)
            } catch (e: Exception) {
                Log.e(TAG, "Error fetching stats for workflow ${workflow.id}: ${e.message}")
                WorkflowStats(
                    connectionId = connection.id ?: "",
                    workflowId = workflow.id,
                    name = workflow.name,
                    active = workflow.active,
                    totalExecutions = 0,
                    lastStatus = null,
                    lastExecutionAt = null
                )
            }
        }
    }.awaitAll()

    stats.sortedByDescending { it.lastExecutionAt ?: "" }
}

suspend fun fetchAllWorkflowsStats(context: Context): Pair<List<WorkflowStats>, Boolean> = coroutineScope {
    val prefs = context.getSharedPreferences(APP_GROUP_NAME, Context.MODE_PRIVATE)
    val rawConnections = prefs.getString(CONNECTIONS_KEY, "[]")
    val connections = Gson().fromJson(rawConnections, Array<Connection>::class.java)?.filter {
        !it.id.isNullOrEmpty() && !it.url.isNullOrEmpty() && !it.authToken.isNullOrEmpty()
    } ?: emptyList()

    if (connections.isEmpty()) {
        return@coroutineScope Pair(emptyList(), true)
    }

    var tokenExpired = false
    val allWorkflows = mutableListOf<WorkflowStats>()

    val results = connections.map { connection ->
        async {
            try {
                val stats = fetchAllWorkflowsWithStats(connection, 20)
                Pair(stats, false)
            } catch (e: Exception) {
                val code = e.message?.let {
                    if (it.contains("401") || it.contains("403")) true else false
                } ?: false
                if (code) {
                    Pair(emptyList(), true)
                } else {
                    Log.e(TAG, "Error fetching workflows for connection ${connection.id}: ${e.message}")
                    Pair(emptyList(), false)
                }
            }
        }
    }.awaitAll()

    for ((workflows, expired) in results) {
        allWorkflows.addAll(workflows)
        if (expired) tokenExpired = true
    }

    val sorted = allWorkflows.sortedByDescending { it.lastExecutionAt ?: "" }
    Pair(sorted, tokenExpired)
}
