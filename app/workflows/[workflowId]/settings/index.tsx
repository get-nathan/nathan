import { updateWorkflow } from '@/api/mutations/workflow'
import { fetchSettings, fetchTimezones } from '@/api/queries/general'
import { fetchWorkflow } from '@/api/queries/workflow'
import InfoPickerRow from '@/components/base/InfoPickerRow'
import InfoRow from '@/components/base/InfoRow'
import buildPlaceholder from '@/components/base/Placeholder'
import RefreshControl from '@/components/base/RefreshControl'
import { useSearchParams } from '@/lib/hooks'
import { queryClient } from '@/lib/query'
import type { WorkflowDetailed } from '@/lib/types'
import { useCurrentConnectionId } from '@/store/persisted'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { Alert, ScrollView, View } from 'react-native'

// 'DEFAULT' means "use the instance default". It has to be sent rather than omitted: newer n8n
// merges settings on update (an omitted key keeps its value) and drops the key when it sees
// 'DEFAULT', while older n8n stores it as is, so it's also read back as the default.
const DEFAULT_VALUE = 'DEFAULT'

function isDefault(value: unknown) {
    return value === undefined || value === null || value === DEFAULT_VALUE
}

function saveLabel(save: boolean | undefined) {
    return save === false ? 'Do not save' : 'Save'
}

function formatTimeout(seconds: number) {
    if (seconds % 3600 === 0) return `${seconds / 3600} hour${seconds === 3600 ? '' : 's'}`
    if (seconds % 60 === 0) return `${seconds / 60} minute${seconds === 60 ? '' : 's'}`
    return `${seconds} seconds`
}

export default function SettingsIndexScreen() {
    const { workflowId } = useSearchParams<{ workflowId: string }>()
    const connectionId = useCurrentConnectionId()
    const workflowQueryKey = [connectionId, 'workflows', workflowId]

    const workflowQuery = useQuery({
        queryKey: workflowQueryKey,
        queryFn: async () => await fetchWorkflow(workflowId),
        enabled: !!workflowId,
    })

    const instanceSettingsQuery = useQuery({
        queryKey: [connectionId, 'settings'],
        queryFn: async () => await fetchSettings(),
    })

    const timezonesQuery = useQuery({
        queryKey: [connectionId, 'timezones'],
        queryFn: async () => await fetchTimezones(),
    })

    const updateWorkflowSettingsMutation = useMutation({
        mutationFn: async (updatedSettings: Record<string, unknown>) => {
            // read the latest cached settings, not the ones from the last render
            const cached = queryClient.getQueryData<WorkflowDetailed>(workflowQueryKey)
            const updatedSettingsObject = {
                ...(cached?.settings ?? {}),
                ...updatedSettings,
            }

            await updateWorkflow(workflowId, {
                settings: updatedSettingsObject,
            })

            return updatedSettingsObject
        },
        onSuccess: (updatedSettingsObject) => {
            // update the cache right away, so the next change builds on this one
            queryClient.setQueryData<WorkflowDetailed>(workflowQueryKey, (old) =>
                old
                    ? { ...old, settings: updatedSettingsObject as WorkflowDetailed['settings'] }
                    : old
            )
            workflowQuery.refetch()
        },
        onError: (error) => {
            Alert.alert('Error', error.message)
        },
    })

    // pickers are disabled while saving, so quick changes don't overwrite each other
    const isSaving = updateWorkflowSettingsMutation.isPending

    const updateSetting = (key: string, value: unknown) => {
        updateWorkflowSettingsMutation.mutate({ [key]: value })
    }

    const workflow = useMemo(() => {
        return workflowQuery.data
    }, [workflowQuery.data])

    const settings = useMemo(() => {
        return instanceSettingsQuery.data
    }, [instanceSettingsQuery.data])

    const timezones = useMemo(() => {
        return timezonesQuery.data
    }, [timezonesQuery.data])

    const defaultTimezone = useMemo(() => {
        return settings?.timezone
    }, [settings])

    // the instance's own defaults, shown next to "Default"
    const defaultSaveError = saveLabel(
        settings?.saveDataErrorExecution === undefined
            ? undefined
            : settings.saveDataErrorExecution === 'all'
    )
    const defaultSaveSuccess = saveLabel(
        settings?.saveDataSuccessExecution === undefined
            ? undefined
            : settings.saveDataSuccessExecution === 'all'
    )
    const defaultSaveManual = saveLabel(settings?.saveManualExecutions)
    const defaultSaveProgress = saveLabel(settings?.saveExecutionProgress)

    const Placeholder = useMemo(() => {
        return buildPlaceholder({
            isLoading: workflowQuery.isLoading,
            isError: workflowQuery.isError,
            hasData: !!workflow,
            emptyLabel: 'Missing workflow',
            errorLabel: workflowQuery.isError
                ? 'Error: ' + workflowQuery.error.message
                : 'Could not fetch workflow, please try again later.',
        })
    }, [workflowQuery.isLoading, workflowQuery.isError, workflowQuery.error?.message, workflow])

    // pleasing compiler
    if (Placeholder || !workflow) {
        return Placeholder
    }

    // older workflows can have no settings at all
    const workflowSettings: Partial<WorkflowDetailed['settings']> = workflow.settings ?? {}
    const executionTimeout = workflowSettings.executionTimeout

    return (
        <>
            <ScrollView
                style={{ flex: 1 }}
                contentInsetAdjustmentBehavior="automatic"
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl onRefresh={workflowQuery.refetch} />}
                contentContainerStyle={{ gap: 0, padding: 0 }}
            >
                <View
                    style={{
                        flexDirection: 'column',
                    }}
                >
                    <InfoRow
                        label="Workflow ID"
                        isCopyable={true}
                        isLight={true}
                        value={workflow.id}
                    />
                    <InfoPickerRow
                        label="Execution Order"
                        isLoading={isSaving}
                        options={[
                            {
                                title: 'v1 (recommended)',
                                value: 'v1',
                                systemIcon: '1.circle',
                                disabled: workflowSettings.executionOrder === 'v1',
                            },
                            {
                                title: 'v0 (legacy)',
                                value: 'v0',
                                systemIcon: '0.circle',
                                disabled: workflowSettings.executionOrder === 'v0',
                            },
                        ]}
                        displayValue={
                            workflowSettings.executionOrder === 'v1'
                                ? 'v1 (recommended)'
                                : 'v0 (legacy)'
                        }
                        onSelect={(value) => updateSetting('executionOrder', value)}
                    />
                    <InfoPickerRow
                        label="Timezone"
                        isLoading={isSaving}
                        options={[
                            {
                                title: `Default (${defaultTimezone})`,
                                value: DEFAULT_VALUE,
                                systemIcon: 'checkmark.circle',
                                disabled: isDefault(workflowSettings.timezone),
                            },
                            ...(timezones
                                ? Object.entries(timezones).map(([key, value]) => ({
                                      title: value,
                                      value: key,
                                      systemIcon: 'clock',
                                  }))
                                : []),
                        ]}
                        displayValue={
                            isDefault(workflowSettings.timezone)
                                ? `Default (${defaultTimezone})`
                                : (timezones?.[workflowSettings.timezone!] ??
                                  workflowSettings.timezone!)
                        }
                        onSelect={(value) => updateSetting('timezone', value)}
                        isLight={true}
                        description="The timezone in which the workflow should run. Used by 'cron' node, for example."
                    />
                    <InfoPickerRow
                        label="Save failed executions"
                        isLoading={isSaving}
                        options={[
                            {
                                title: `Default (${defaultSaveError})`,
                                value: DEFAULT_VALUE,
                                systemIcon: 'checkmark.circle',
                                disabled: isDefault(workflowSettings.saveDataErrorExecution),
                            },
                            {
                                title: 'Save',
                                value: 'all',
                                systemIcon: 'checkmark.circle',
                                disabled: workflowSettings.saveDataErrorExecution === 'all',
                            },
                            {
                                title: 'Do not save',
                                value: 'none',
                                systemIcon: 'xmark.circle',
                                disabled: workflowSettings.saveDataErrorExecution === 'none',
                            },
                        ]}
                        displayValue={
                            isDefault(workflowSettings.saveDataErrorExecution)
                                ? `Default (${defaultSaveError})`
                                : saveLabel(workflowSettings.saveDataErrorExecution === 'all')
                        }
                        onSelect={(value) => updateSetting('saveDataErrorExecution', value)}
                        description="Whether to save data of executions that fail."
                    />
                    <InfoPickerRow
                        label="Save successful executions"
                        isLoading={isSaving}
                        options={[
                            {
                                title: `Default (${defaultSaveSuccess})`,
                                value: DEFAULT_VALUE,
                                systemIcon: 'checkmark.circle',
                                disabled: isDefault(workflowSettings.saveDataSuccessExecution),
                            },
                            {
                                title: 'Save',
                                value: 'all',
                                systemIcon: 'checkmark.circle',
                                disabled: workflowSettings.saveDataSuccessExecution === 'all',
                            },
                            {
                                title: 'Do not save',
                                value: 'none',
                                systemIcon: 'xmark.circle',
                                disabled: workflowSettings.saveDataSuccessExecution === 'none',
                            },
                        ]}
                        displayValue={
                            isDefault(workflowSettings.saveDataSuccessExecution)
                                ? `Default (${defaultSaveSuccess})`
                                : saveLabel(workflowSettings.saveDataSuccessExecution === 'all')
                        }
                        onSelect={(value) => updateSetting('saveDataSuccessExecution', value)}
                        isLight={true}
                        description="Whether to save data of executions that finish successfully."
                    />
                    <InfoPickerRow
                        label="Save manual executions"
                        isLoading={isSaving}
                        options={[
                            {
                                title: `Default (${defaultSaveManual})`,
                                value: DEFAULT_VALUE,
                                systemIcon: 'checkmark.circle',
                                disabled: isDefault(workflowSettings.saveManualExecutions),
                            },
                            {
                                title: 'Save',
                                value: true,
                                systemIcon: 'checkmark.circle',
                                disabled: workflowSettings.saveManualExecutions === true,
                            },
                            {
                                title: 'Do not save',
                                value: false,
                                systemIcon: 'xmark.circle',
                                disabled: workflowSettings.saveManualExecutions === false,
                            },
                        ]}
                        displayValue={
                            isDefault(workflowSettings.saveManualExecutions)
                                ? `Default (${defaultSaveManual})`
                                : saveLabel(workflowSettings.saveManualExecutions)
                        }
                        onSelect={(value) => updateSetting('saveManualExecutions', value)}
                        description="Whether to save data of executions that are started manually from the editor."
                    />
                    <InfoPickerRow
                        label="Save execution progress"
                        isLoading={isSaving}
                        options={[
                            {
                                title: `Default (${defaultSaveProgress})`,
                                value: DEFAULT_VALUE,
                                systemIcon: 'checkmark.circle',
                                disabled: isDefault(workflowSettings.saveExecutionProgress),
                            },
                            {
                                title: 'Save',
                                value: true,
                                systemIcon: 'checkmark.circle',
                                disabled: workflowSettings.saveExecutionProgress === true,
                            },
                            {
                                title: 'Do not save',
                                value: false,
                                systemIcon: 'xmark.circle',
                                disabled: workflowSettings.saveExecutionProgress === false,
                            },
                        ]}
                        displayValue={
                            isDefault(workflowSettings.saveExecutionProgress)
                                ? `Default (${defaultSaveProgress})`
                                : saveLabel(workflowSettings.saveExecutionProgress)
                        }
                        onSelect={(value) => updateSetting('saveExecutionProgress', value)}
                        isLight={true}
                        description="Whether to save data after each node execution. This allows you to resume from where execution stopped if there is an error, but may increase latency."
                    />
                    <InfoPickerRow
                        label="Timeout Workflow"
                        isLoading={isSaving}
                        options={[
                            {
                                title: 'Disabled',
                                value: -1,
                                systemIcon: 'xmark.circle',
                            },
                            {
                                title: '5 minutes',
                                value: 5 * 60,
                                systemIcon: 'clock',
                            },
                            {
                                title: '10 minutes',
                                value: 10 * 60,
                                systemIcon: 'clock',
                            },
                            {
                                title: '20 minutes',
                                value: 20 * 60,
                                systemIcon: 'clock',
                            },
                            {
                                title: '30 minutes',
                                value: 30 * 60,
                                systemIcon: 'clock',
                            },
                            {
                                title: '1 hour',
                                value: 60 * 60,
                                systemIcon: 'clock',
                            },
                            {
                                title: '2 hours',
                                value: 2 * 60 * 60,
                                systemIcon: 'clock',
                            },
                            {
                                title: '4 hours',
                                value: 4 * 60 * 60,
                                systemIcon: 'clock',
                            },
                            {
                                title: '6 hours',
                                value: 6 * 60 * 60,
                                systemIcon: 'clock',
                            },
                            {
                                title: '8 hours',
                                value: 8 * 60 * 60,
                                systemIcon: 'clock',
                            },
                            {
                                title: '12 hours',
                                value: 12 * 60 * 60,
                                systemIcon: 'clock',
                            },
                        ]}
                        displayValue={
                            // n8n stores -1 for a disabled timeout
                            executionTimeout && executionTimeout > 0
                                ? formatTimeout(executionTimeout)
                                : 'Disabled'
                        }
                        onSelect={(value) => updateSetting('executionTimeout', value)}
                        description="Whether to cancel workflow execution after a defined time."
                    />
                </View>
            </ScrollView>
        </>
    )
}
