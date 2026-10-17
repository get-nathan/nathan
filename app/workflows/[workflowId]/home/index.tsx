import { createTag } from '@/api/mutations/general'
import {
    archiveWorkflow,
    deleteWorkflow,
    unarchiveWorkflow,
    updateWorkflow,
} from '@/api/mutations/workflow'
import { fetchTags } from '@/api/queries/general'
import { fetchWorkflow } from '@/api/queries/workflow'
import WorkflowWidgetMessage from '@/components/WorkflowWidgetMessage'
import ActivityIndicator from '@/components/base/ActivityIndicator'
import HeaderItem from '@/components/base/HeaderItem'
import { HeaderTouchableOpacity } from '@/components/base/HeaderTouchableOpacity'
import InfoPickerRow from '@/components/base/InfoPickerRow'
import InfoRow from '@/components/base/InfoRow'
import buildPlaceholder from '@/components/base/Placeholder'
import RefreshControl from '@/components/base/RefreshControl'
import Text from '@/components/base/Text'
import { formatDate } from '@/lib/format'
import { queryClient } from '@/lib/query'
import { useCurrentConnectionId, usePersistedStore } from '@/store/persisted'
import { COLORS } from '@/theme/colors'
import Alert from '@blazejkustra/react-native-alert'
import { Ionicons } from '@expo/vector-icons'
import { useMutation, useQuery } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { Stack, router, useLocalSearchParams, useNavigation } from 'expo-router'
import { useCallback, useLayoutEffect, useMemo, useState } from 'react'
import { ScrollView, TouchableOpacity, View } from 'react-native'
import ContextMenu from 'react-native-context-menu-view'

export default function WorkflowIndexScreen() {
    const { workflowId } = useLocalSearchParams<{ workflowId: string }>()
    const navigation = useNavigation()

    const acknowledged = usePersistedStore((state) => state.acknowledgments)
    const acknowledge = usePersistedStore((state) => state.acknowledge)
    const connectionId = useCurrentConnectionId()
    const [isDeleted, setIsDeleted] = useState(false)

    const workflowQuery = useQuery({
        queryKey: [connectionId, 'workflows', workflowId],
        queryFn: async () => await fetchWorkflow(workflowId),
        // a deleted workflow would 404 while the screen is dismissed
        enabled: !!workflowId && !isDeleted,
    })

    const tagsQuery = useQuery({
        queryKey: [connectionId, 'tags'],
        queryFn: async () => await fetchTags(),
    })

    // workflow lists (home, "All workflows") are `[connectionId, 'projects', projectId, 'workflows']`
    const invalidateWorkflowLists = useCallback(() => {
        queryClient.invalidateQueries({
            queryKey: [connectionId, 'projects'],
            predicate: (query) => query.queryKey[3] === 'workflows',
        })
    }, [connectionId])

    const updateWorkflowMutation = useMutation({
        mutationFn: async (updateData: Record<string, unknown>) => {
            await updateWorkflow(workflowId, updateData)
        },
        onSuccess: () => {
            workflowQuery.refetch()
            invalidateWorkflowLists()
        },
        onError: (error) => {
            Alert.alert('Error', error.message)
        },
    })

    const archiveWorkflowMutation = useMutation({
        mutationFn: async () => await archiveWorkflow(workflowId),
        onSuccess: () => {
            workflowQuery.refetch()
            invalidateWorkflowLists()
        },
        onError: (error) => {
            Alert.alert('Error', error.message)
        },
    })

    const unarchiveWorkflowMutation = useMutation({
        mutationFn: async () => await unarchiveWorkflow(workflowId),
        onSuccess: () => {
            workflowQuery.refetch()
            invalidateWorkflowLists()
        },
        onError: (error) => {
            Alert.alert('Error', error.message)
        },
    })

    const deleteWorkflowMutation = useMutation({
        mutationFn: async () => await deleteWorkflow(workflowId),
        onSuccess: () => {
            setIsDeleted(true)
            queryClient.removeQueries({ queryKey: [connectionId, 'workflows', workflowId] })
            invalidateWorkflowLists()
            router.dismissTo('/home')
        },
        onError: (error) => {
            Alert.alert('Error', error.message)
        },
    })

    const createTagMutation = useMutation({
        mutationFn: async (tagName: string) => {
            const createdTag = await createTag({ name: tagName })
            return createdTag
        },
        onError: (error) => {
            Alert.alert('Error', error.message)
        },
    })

    const workflow = useMemo(() => {
        return workflowQuery.data
    }, [workflowQuery.data])

    const tags = useMemo(() => {
        return tagsQuery.data
    }, [tagsQuery.data])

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

    useLayoutEffect(() => {
        // this changes the visual title of the page
        if (workflow?.name) {
            navigation.setOptions({
                title: workflow.name,
                headerRight: deleteWorkflowMutation.isPending
                    ? () => (
                          <HeaderItem>
                              <ActivityIndicator sm={true} monochrome={true} />
                          </HeaderItem>
                      )
                    : () => (
                          <ContextMenu
                              dropdownMenuMode={true}
                              actions={[
                                  {
                                      title: 'Close',
                                      systemIcon: 'xmark',
                                  },
                                  {
                                      title: 'Rename',
                                      systemIcon: 'pencil',
                                  },
                                  {
                                      title: 'Delete',
                                      destructive: true,
                                      systemIcon: 'trash',
                                  },
                              ]}
                              onPress={(e) => {
                                  if (e.nativeEvent.name === 'Close') {
                                      if (!acknowledged.swipeLeftWorkflow) {
                                          acknowledge('swipeLeftWorkflow')
                                          Alert.alert(
                                              'Quick Tip',
                                              'You can swipe left to go back!',
                                              [{ text: 'Good to know!', style: 'cancel' }]
                                          )
                                      }
                                      router.back()
                                      return
                                  }

                                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid)

                                  if (e.nativeEvent.name === 'Rename') {
                                      Alert.prompt(
                                          'Rename workflow',
                                          'Enter the new name for your workflow',
                                          [
                                              { text: 'Cancel', style: 'cancel' },
                                              {
                                                  text: 'Rename',
                                                  onPress: (text?: string) => {
                                                      if (!text) return
                                                      updateWorkflowMutation.mutate({
                                                          name: text,
                                                      })
                                                  },
                                              },
                                          ]
                                      )
                                  }

                                  if (e.nativeEvent.name === 'Delete') {
                                      Alert.alert(
                                          'Are you sure?',
                                          'This action cannot be undone.',
                                          [
                                              { text: 'Cancel', style: 'cancel' },
                                              {
                                                  text: 'Delete',
                                                  style: 'destructive',
                                                  onPress: () => {
                                                      Alert.alert(
                                                          'Are you super duper sure?',
                                                          'The workflow will be deleted and cannot be recovered.',
                                                          [
                                                              {
                                                                  text: 'Cancel',
                                                                  style: 'cancel',
                                                              },
                                                              {
                                                                  text: 'Delete workflow',
                                                                  style: 'destructive',
                                                                  onPress: () => {
                                                                      deleteWorkflowMutation.mutate()
                                                                      return
                                                                  },
                                                              },
                                                          ]
                                                      )
                                                  },
                                              },
                                          ]
                                      )
                                      return
                                  }
                              }}
                          >
                              <HeaderTouchableOpacity>
                                  <Ionicons
                                      name="ellipsis-horizontal-sharp"
                                      size={32}
                                      color={COLORS.text}
                                  />
                              </HeaderTouchableOpacity>
                          </ContextMenu>
                      ),
            })
        }
    }, [
        navigation,
        workflow,
        acknowledged,
        acknowledge,
        deleteWorkflowMutation.isPending,
        deleteWorkflowMutation.mutate,
        updateWorkflowMutation.mutate,
    ])

    // pleasing compiler
    if (Placeholder || !workflow) {
        return Placeholder
    }

    return (
        <>
            <Stack.Screen
                options={{
                    title: workflow.name,
                }}
            />
            <ScrollView
                style={{ flex: 1 }}
                contentInsetAdjustmentBehavior="automatic"
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl onRefresh={workflowQuery.refetch} />}
                contentContainerStyle={{ gap: 0, padding: 0 }}
            >
                <WorkflowWidgetMessage />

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
                    <InfoRow label="Version ID" isCopyable={true} value={workflow.versionId} />
                    <InfoRow
                        label="Created"
                        value={formatDate(workflow.createdAt)}
                        isLight={true}
                    />
                    <InfoRow label="Updated" value={formatDate(workflow.updatedAt)} />
                    <InfoRow
                        label="Nodes"
                        value={`This workflow has ${workflow.nodes.length} nodes`}
                        isLight={true}
                        description={
                            workflow.nodes && workflow.nodes.length > 0 ? (
                                <View
                                    style={{
                                        flexDirection: 'row',
                                        gap: 4,
                                        flexWrap: 'wrap',
                                        rowGap: 6,
                                    }}
                                >
                                    {workflow.nodes.map((node) => (
                                        <TouchableOpacity
                                            key={node.id}
                                            style={{
                                                padding: 4,
                                                paddingHorizontal: 6,
                                                borderRadius: 16,
                                                backgroundColor: COLORS.bgLevel2,
                                                borderWidth: 0.8,
                                                borderColor: COLORS.hr,
                                            }}
                                        >
                                            <Text style={{ fontSize: 12 }}>{node.name}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            ) : (
                                <Text style={{ fontSize: 12, color: COLORS.textMuted }}>
                                    No nodes
                                </Text>
                            )
                        }
                    />
                    <InfoPickerRow
                        label="Active"
                        options={[
                            {
                                title: 'YES',
                                value: true,
                                systemIcon: 'checkmark.circle',
                            },
                            {
                                title: 'NO',
                                value: false,
                                systemIcon: 'xmark.circle',
                            },
                        ]}
                        displayValue={workflow.active ? 'YES' : 'NO'}
                        tint={workflow.active ? COLORS.success : undefined}
                        onSelect={(value) => {
                            if (value === workflow.active) return

                            Alert.alert(
                                'Activate workflow',
                                `Are you sure you want to ${value ? 'activate' : 'deactivate'} this workflow?`,
                                [
                                    { text: 'Cancel', style: 'cancel' },
                                    {
                                        text: value ? 'Activate' : 'Deactivate',
                                        style: 'destructive',
                                        onPress: () => {
                                            updateWorkflowMutation.mutate({ active: value })
                                        },
                                    },
                                ]
                            )
                        }}
                    />
                    <InfoPickerRow
                        label="Archived"
                        options={[
                            {
                                title: 'YES',
                                value: true,
                                systemIcon: 'checkmark.circle',
                            },
                            {
                                title: 'NO',
                                value: false,
                                systemIcon: 'xmark.circle',
                            },
                        ]}
                        displayValue={workflow.isArchived ? 'YES' : 'NO'}
                        tint={workflow.isArchived ? COLORS.warning : undefined}
                        onSelect={(value) => {
                            if (value === workflow.isArchived) return

                            if (value) {
                                Alert.alert(
                                    'Archive workflow',
                                    'Are you sure you want to archive this workflow?',
                                    [
                                        { text: 'Cancel', style: 'cancel' },
                                        {
                                            text: 'Archive',
                                            style: 'destructive',
                                            onPress: () => {
                                                archiveWorkflowMutation.mutate()
                                            },
                                        },
                                    ]
                                )
                            } else {
                                unarchiveWorkflowMutation.mutate()
                            }
                        }}
                        isLight={true}
                    />
                    <InfoRow
                        label="Tags"
                        value={
                            <ContextMenu
                                dropdownMenuMode={true}
                                actions={[
                                    {
                                        title: 'Add new tag',
                                        systemIcon: 'plus',
                                    },
                                    ...(tags
                                        ? tags
                                              .filter(
                                                  (tag) =>
                                                      !workflow.tags?.find((t) => t.id === tag.id)
                                              )
                                              .map((tag) => ({
                                                  title: tag.name,
                                                  systemIcon: 'tag',
                                              }))
                                        : []),
                                ]}
                                onPress={(e) => {
                                    if (e.nativeEvent.name === 'Add new tag') {
                                        Alert.prompt('Add tag', 'Enter the name for your new tag', [
                                            { text: 'Cancel', style: 'cancel' },
                                            {
                                                text: 'Add',
                                                onPress: async (text?: string) => {
                                                    if (!text) return

                                                    const createdTag =
                                                        await createTagMutation.mutateAsync(text)
                                                    updateWorkflowMutation.mutate({
                                                        tags: [
                                                            ...(workflow.tags
                                                                ? workflow.tags.map((t) => t.id)
                                                                : []),
                                                            createdTag.id,
                                                        ],
                                                    })
                                                },
                                            },
                                        ])
                                        return
                                    }

                                    const selectedTag = tags?.find(
                                        (t) => t.name === e.nativeEvent.name
                                    )
                                    if (!selectedTag) return

                                    updateWorkflowMutation.mutate({
                                        tags: [
                                            ...(workflow.tags
                                                ? workflow.tags.map((t) => t.id)
                                                : []),
                                            selectedTag.id,
                                        ],
                                    })
                                }}
                            >
                                <TouchableOpacity
                                    style={{
                                        padding: 8,
                                        borderRadius: 16,
                                        backgroundColor: COLORS.bgLevel2,
                                        borderWidth: 0.8,
                                        borderColor: COLORS.hr,
                                    }}
                                >
                                    <Text style={{ fontSize: 14 }}>Tap here to add a tag</Text>
                                </TouchableOpacity>
                            </ContextMenu>
                        }
                        description={
                            workflow.tags && workflow.tags.length > 0 ? (
                                <View
                                    style={{
                                        flexDirection: 'row',
                                        gap: 4,
                                        flexWrap: 'wrap',
                                        rowGap: 6,
                                    }}
                                >
                                    {workflow.tags.map((tag) => (
                                        <TouchableOpacity
                                            key={tag.id}
                                            onPress={() => {
                                                Alert.alert(
                                                    'Remove tag',
                                                    'Are you sure you want to remove this tag?',
                                                    [
                                                        { text: 'Cancel', style: 'cancel' },
                                                        {
                                                            text: 'Remove',
                                                            style: 'destructive',
                                                            onPress: () => {
                                                                updateWorkflowMutation.mutate({
                                                                    tags: workflow.tags
                                                                        .filter(
                                                                            (t) => t.id !== tag.id
                                                                        )
                                                                        .map((t) => t.id),
                                                                })
                                                            },
                                                        },
                                                    ]
                                                )
                                            }}
                                            style={{
                                                padding: 4,
                                                paddingHorizontal: 6,
                                                borderRadius: 16,
                                                backgroundColor: COLORS.bgLevel2,
                                                borderWidth: 0.8,
                                                borderColor: COLORS.hr,
                                            }}
                                        >
                                            <Text style={{ fontSize: 12 }}>{tag.name}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            ) : (
                                <Text style={{ fontSize: 12, color: COLORS.textMuted }}>
                                    No tags
                                </Text>
                            )
                        }
                    />
                </View>
            </ScrollView>
        </>
    )
}
