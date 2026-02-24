package com.n8n.mobile

import com.google.gson.annotations.SerializedName

const val APP_GROUP_NAME = "group.com.n8n.mobile"
const val CONNECTIONS_KEY = "connections"
const val IS_SUBSCRIBED_KEY = "isSubscribed"

data class Connection(
    val id: String?,
    val url: String?,
    val email: String?,
    val authToken: String?,
    val browserId: String?
)

data class N8nWorkflow(
    val id: String,
    val name: String,
    val active: Boolean,
    val updatedAt: String?
)

data class WorkflowsResponse(
    val count: Int?,
    val data: List<N8nWorkflow>
)

data class N8nExecution(
    val id: String?,
    val workflowId: String?,
    val status: String?,
    val startedAt: String?,
    val stoppedAt: String?
)

data class ExecutionsResponse(
    val results: List<N8nExecution>,
    val count: Int
)

data class DataWrapper<T>(
    val data: T
)

data class WorkflowStats(
    val connectionId: String,
    val workflowId: String,
    val name: String,
    val active: Boolean,
    val totalExecutions: Int,
    val lastStatus: String?,
    val lastExecutionAt: String?
)

data class WorkflowListItem(
    val id: String,
    val name: String,
    val workflowId: String,
    val connection: Connection
)
