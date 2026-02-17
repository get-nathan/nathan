import { updateWorkflow } from '@/api/mutations/workflow'
import { fetchSettings, fetchTimezones } from '@/api/queries/general'
import { fetchWorkflow } from '@/api/queries/workflow'
import InfoPickerRow from '@/components/base/InfoPickerRow'
import InfoRow from '@/components/base/InfoRow'
import buildPlaceholder from '@/components/base/Placeholder'
import RefreshControl from '@/components/base/RefreshControl'
import { useSearchParams } from '@/lib/hooks'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { Alert, ScrollView, View } from 'react-native'

export default function SettingsIndexScreen() {
    const { workflowId } = useSearchParams<{ workflowId: string }>()

    const workflowQuery = useQuery({
        queryKey: ['workflows', workflowId],
        queryFn: async () => await fetchWorkflow(workflowId),
        enabled: !!workflowId,
    })

    const instanceSettingsQuery = useQuery({
        queryKey: ['settings'],
        queryFn: async () => await fetchSettings(),
    })

    const timezonesQuery = useQuery({
        queryKey: ['timezones'],
        queryFn: async () => await fetchTimezones(),
    })

    const updateWorkflowSettingsMutation = useMutation({
        mutationFn: async (updatedSettings: Record<string, unknown>): Promise<void> => {
            const updatedSettingsObject = {
                ...workflow?.settings,
                ...updatedSettings,
            }

            console.log(JSON.stringify(updatedSettingsObject, null, 2))

            await updateWorkflow(workflowId, {
                settings: updatedSettingsObject,
            })
        },
        onSuccess: () => {
            workflowQuery.refetch()
        },
        onError: (error) => {
            Alert.alert('Error', error.message)
        },
    })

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
                        options={[
                            {
                                title: 'v1 (recommended)',
                                value: 'v1',
                                systemIcon: '1.circle',
                                disabled: workflow.settings.executionOrder === 'v1',
                            },
                            {
                                title: 'v0 (legacy)',
                                value: 'v0',
                                systemIcon: '0.circle',
                                disabled: workflow.settings.executionOrder === 'v0',
                            },
                        ]}
                        displayValue={
                            workflow.settings.executionOrder === 'v1'
                                ? 'v1 (recommended)'
                                : 'v0 (legacy)'
                        }
                        onSelect={(value) => {
                            updateWorkflowSettingsMutation.mutate({ executionOrder: value })
                        }}
                    />
                    <InfoPickerRow
                        label="Timezone"
                        options={[
                            {
                                title: `Default (${defaultTimezone})`,
                                value: 'DEFAULT',
                                systemIcon: 'checkmark.circle',
                                disabled: workflow.settings.timezone === undefined,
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
                            workflow.settings.timezone && timezones?.[workflow.settings.timezone]
                                ? timezones[workflow.settings.timezone]
                                : `Default (${defaultTimezone})`
                        }
                        onSelect={(value) => {
                            updateWorkflowSettingsMutation.mutate({ timezone: value })
                        }}
                        isLight={true}
                        description="The timezone in which the workflow should run. Used by 'cron' node, for example."
                    />
                    <InfoPickerRow
                        label="Save failed executions"
                        options={[
                            {
                                title: 'Default (Save)',
                                value: 'DEFAULT',
                                systemIcon: 'checkmark.circle',
                                disabled: workflow.settings.saveDataErrorExecution === undefined,
                            },
                            {
                                title: 'Save',
                                value: 'all',
                                systemIcon: 'checkmark.circle',
                                disabled: workflow.settings.saveDataErrorExecution === 'all',
                            },
                            {
                                title: 'Do not save',
                                value: 'none',
                                systemIcon: 'xmark.circle',
                                disabled: workflow.settings.saveDataErrorExecution === 'none',
                            },
                        ]}
                        displayValue={
                            workflow.settings.saveDataErrorExecution
                                ? workflow.settings.saveDataErrorExecution === 'all'
                                    ? 'Save'
                                    : 'Do not save'
                                : 'Default (Save)'
                        }
                        onSelect={(value) => {
                            updateWorkflowSettingsMutation.mutate({
                                saveDataErrorExecution: value,
                            })
                        }}
                        description="Whether to save data of executions that fail."
                    />
                    <InfoPickerRow
                        label="Save successful executions"
                        options={[
                            {
                                title: 'Default (Save)',
                                value: 'DEFAULT',
                                systemIcon: 'checkmark.circle',
                                disabled: workflow.settings.saveDataSuccessExecution === undefined,
                            },
                            {
                                title: 'Save',
                                value: 'all',
                                systemIcon: 'checkmark.circle',
                                disabled: workflow.settings.saveDataSuccessExecution === 'all',
                            },
                            {
                                title: 'Do not save',
                                value: 'none',
                                systemIcon: 'xmark.circle',
                                disabled: workflow.settings.saveDataSuccessExecution === 'none',
                            },
                        ]}
                        displayValue={
                            workflow.settings.saveDataSuccessExecution
                                ? workflow.settings.saveDataSuccessExecution === 'all'
                                    ? 'Save'
                                    : 'Do not save'
                                : 'Default (Save)'
                        }
                        onSelect={(value) => {
                            updateWorkflowSettingsMutation.mutate({
                                saveDataSuccessExecution: value,
                            })
                        }}
                        isLight={true}
                        description="Whether to save data of executions that finish successfully."
                    />
                    <InfoPickerRow
                        label="Save manual executions"
                        options={[
                            {
                                title: 'Default (Save)',
                                value: 'DEFAULT',
                                systemIcon: 'checkmark.circle',
                                disabled: workflow.settings.saveManualExecutions === undefined,
                            },
                            {
                                title: 'Save',
                                value: true,
                                systemIcon: 'checkmark.circle',
                                disabled: workflow.settings.saveManualExecutions === true,
                            },
                            {
                                title: 'Do not save',
                                value: false,
                                systemIcon: 'xmark.circle',
                                disabled: workflow.settings.saveManualExecutions === false,
                            },
                        ]}
                        displayValue={
                            workflow.settings.saveManualExecutions !== undefined
                                ? workflow.settings.saveManualExecutions
                                    ? 'Save'
                                    : 'Do not save'
                                : 'Default (Save)'
                        }
                        onSelect={(value) => {
                            updateWorkflowSettingsMutation.mutate({
                                saveManualExecutions: value,
                            })
                        }}
                        description="Whether to save data of executions that are started manually from the editor."
                    />
                    <InfoPickerRow
                        label="Save execution progress"
                        options={[
                            {
                                title: 'Default (Save)',
                                value: 'DEFAULT',
                                systemIcon: 'checkmark.circle',
                                disabled: workflow.settings.saveExecutionProgress === undefined,
                            },
                            {
                                title: 'Save',
                                value: true,
                                systemIcon: 'checkmark.circle',
                                disabled: workflow.settings.saveExecutionProgress === true,
                            },
                            {
                                title: 'Do not save',
                                value: false,
                                systemIcon: 'xmark.circle',
                                disabled: workflow.settings.saveExecutionProgress === false,
                            },
                        ]}
                        displayValue={
                            workflow.settings.saveExecutionProgress !== undefined
                                ? workflow.settings.saveExecutionProgress
                                    ? 'Save'
                                    : 'Do not save'
                                : 'Default (Save)'
                        }
                        onSelect={(value) => {
                            updateWorkflowSettingsMutation.mutate({
                                saveExecutionProgress: value,
                            })
                        }}
                        isLight={true}
                        description="Whether to save data after each node execution. This allows you to resume from where execution stopped if there is an error, but may increase latency."
                    />
                    <InfoPickerRow
                        label="Timeout Workflow"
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
                            workflow.settings.executionTimeout
                                ? workflow.settings.executionTimeout > 60
                                    ? `${workflow.settings.executionTimeout / 60} minutes`
                                    : `${workflow.settings.executionTimeout} seconds`
                                : 'Disabled'
                        }
                        onSelect={(value) => {
                            updateWorkflowSettingsMutation.mutate({
                                executionTimeout: value,
                            })
                        }}
                        description="Whether to cancel workflow execution after a defined time."
                    />
                </View>
            </ScrollView>
        </>
    )
}
