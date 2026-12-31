'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from '@tanstack/react-form';
import axios from 'axios';
import { Plus, Pencil, Trash2, X } from 'lucide-react';

import { conditionSchema, type Condition } from '@squidflag/contracts';
import { Can } from '@/components/ui/auth/can';
import { createRule, updateRule, deleteRule } from '@/lib/dashboardApi';
import type { FlagRuleResponse } from '@/types/flag';
import { AlertDialog } from 'radix-ui';

type RuleManagementProps = {
  organizationId: string;
  projectId: string;
  environmentId: string;
  flagKey: string;
  hasConfig: boolean;
  rules: FlagRuleResponse[];
};

type ConditionDraft = {
  operator: Condition['operator'];
  attribute: string;
  value: string;
};

type RuleFormValues = {
  priority: string;
  value: boolean;
  conditions: ConditionDraft[];
};

type RuleEditorProps = {
  initialValues: RuleFormValues;
  isEditing: boolean;
  isPending: boolean;
  existingPriorities: number[];
  onCancel: () => void;
  onSave: (values: { priority: number; value: boolean; conditions: Condition[] }) => Promise<void>;
};

const operators: { value: Condition['operator']; label: string }[] = [
  { value: 'equals', label: 'Equals' },
  { value: 'notEquals', label: 'Does not equal' },
  { value: 'in', label: 'Is in' },
  { value: 'notIn', label: 'Is not in' },
  { value: 'startsWith', label: 'Starts with' },
  { value: 'endsWith', label: 'Ends with' },
  { value: 'contains', label: 'Contains' },
  { value: 'gt', label: 'Greater than' },
  { value: 'gte', label: 'Greater than or equal' },
  { value: 'lt', label: 'Less than' },
  { value: 'lte', label: 'Less than or equal' },
  { value: 'exists', label: 'Exists' },
  { value: 'versionEquals', label: 'Version equals' },
  { value: 'versionGt', label: 'Version greater than' },
  { value: 'versionGte', label: 'Version greater than or equal' },
  { value: 'versionLt', label: 'Version less than' },
  { value: 'versionLte', label: 'Version less than or equal' },
];

function defaultConditionValue(operator: Condition['operator']): string {
  if (operator === 'exists') return 'true';
  if (operator === 'in' || operator === 'notIn') return 'value';
  if (['gt', 'gte', 'lt', 'lte'].includes(operator)) return '0';
  if (operator.startsWith('version')) return '1.0.0';
  return '';
}

function toDraft(condition: Condition): ConditionDraft {
  return {
    operator: condition.operator,
    attribute: condition.attribute,
    value: Array.isArray(condition.value) ? condition.value.join(', ') : String(condition.value),
  };
}

function toCondition(draft: ConditionDraft) {
  let value: unknown = draft.value;

  if (draft.operator === 'in' || draft.operator === 'notIn') {
    value = draft.value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  } else if (draft.operator === 'exists') {
    value = draft.value === 'true';
  } else if (['gt', 'gte', 'lt', 'lte'].includes(draft.operator)) {
    value = Number(draft.value);
  }

  return conditionSchema.safeParse({
    operator: draft.operator,
    attribute: draft.attribute.trim(),
    value,
  });
}

function getApiError(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;

    if (Array.isArray(message)) return message.join(', ');
    if (typeof message === 'string') return message;
  }

  return fallback;
}

function formatCondition(condition: Condition): string {
  const operatorLabel =
    operators.find((operator) => operator.value === condition.operator)?.label ??
    condition.operator;

  const value = Array.isArray(condition.value)
    ? condition.value.join(', ')
    : String(condition.value);

  return `${condition.attribute} ${operatorLabel.toLowerCase()} ${value}`;
}

function RuleEditor({
  initialValues,
  isEditing,
  isPending,
  existingPriorities,
  onCancel,
  onSave,
}: RuleEditorProps) {
  const [formError, setFormError] = useState('');

  const form = useForm({
    defaultValues: initialValues,

    onSubmit: async ({ value }) => {
      setFormError('');

      const priority = Number(value.priority);

      if (!Number.isInteger(priority) || priority < 1) {
        setFormError('Priority must be a positive whole number.');
        return;
      }
      if (existingPriorities.includes(priority)) {
        setFormError('This priority is already used by another rule.');
        return;
      }
      if (value.conditions.length === 0) {
        setFormError('Add at least one condition.');
        return;
      }

      const conditions: Condition[] = [];

      for (const draft of value.conditions) {
        const parsed = toCondition(draft);

        if (!parsed.success) {
          setFormError(parsed.error.issues[0]?.message ?? 'One or more conditions are invalid.');
          return;
        }

        conditions.push(parsed.data);
      }

      await onSave({
        priority,
        value: value.value,
        conditions,
      });
    },
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
      className="space-y-5 rounded-lg border border-border bg-background p-4"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">{isEditing ? 'Edit rule' : 'Create rule'}</h3>

        <button
          type="button"
          onClick={onCancel}
          aria-label="Close rule form"
          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X size={16} />
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <form.Field
          name="priority"
          validators={{
            onChange: ({ value }) => {
              const priority = Number(value);

              return Number.isInteger(priority) && priority >= 1
                ? undefined
                : 'Priority must be a positive whole number.';
            },
          }}
        >
          {(field) => (
            <div className="space-y-2">
              <label htmlFor="rule-priority" className="text-sm font-medium">
                Priority
              </label>

              <input
                id="rule-priority"
                type="number"
                min={1}
                step={1}
                required
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
                className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary"
              />

              <p className="text-xs text-muted-foreground">Lower numbers are evaluated first.</p>

              {field.state.meta.errors.length > 0 && (
                <p className="text-xs text-destructive">{field.state.meta.errors.join(', ')}</p>
              )}
            </div>
          )}
        </form.Field>

        <form.Field name="value">
          {(field) => (
            <div className="space-y-2">
              <label htmlFor="rule-result" className="text-sm font-medium">
                Return value
              </label>

              <select
                id="rule-result"
                value={String(field.state.value)}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value === 'true')}
                className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary"
              >
                <option value="true">True</option>
                <option value="false">False</option>
              </select>
            </div>
          )}
        </form.Field>
      </div>

      <form.Field name="conditions">
        {(field) => (
          <div className="space-y-3">
            <div>
              <h4 className="text-sm font-medium">Conditions</h4>
              <p className="mt-1 text-xs text-muted-foreground">
                All conditions must match for this rule to apply.
              </p>
            </div>

            {field.state.value.map((condition, index) => (
              <div key={index} className="space-y-3 rounded-lg border border-border p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    Condition {index + 1}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      field.handleChange((current) =>
                        current.filter((_, conditionIndex) => conditionIndex !== index),
                      )
                    }
                    disabled={field.state.value.length === 1}
                    className="cursor-pointer text-xs text-muted-foreground hover:text-destructive disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Remove
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor={`condition-attribute-${index}`} className="text-xs font-medium">
                      Attribute
                    </label>

                    <input
                      id={`condition-attribute-${index}`}
                      value={condition.attribute}
                      onChange={(event) =>
                        field.handleChange((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, attribute: event.target.value } : item,
                          ),
                        )
                      }
                      placeholder="e.g. country"
                      required
                      className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-primary"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor={`condition-operator-${index}`} className="text-xs font-medium">
                      Operator
                    </label>

                    <select
                      id={`condition-operator-${index}`}
                      value={condition.operator}
                      onChange={(event) => {
                        const operator = event.target.value as Condition['operator'];

                        field.handleChange((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? {
                                  ...item,
                                  operator,
                                  value: defaultConditionValue(operator),
                                }
                              : item,
                          ),
                        );
                      }}
                      className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm outline-none focus:border-primary"
                    >
                      {operators.map((operator) => (
                        <option key={operator.value} value={operator.value}>
                          {operator.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor={`condition-value-${index}`} className="text-xs font-medium">
                    Value
                  </label>

                  {condition.operator === 'exists' ? (
                    <select
                      id={`condition-value-${index}`}
                      value={condition.value}
                      onChange={(event) =>
                        field.handleChange((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, value: event.target.value } : item,
                          ),
                        )
                      }
                      className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-primary"
                    >
                      <option value="true">Exists</option>
                      <option value="false">Does not exist</option>
                    </select>
                  ) : (
                    <input
                      id={`condition-value-${index}`}
                      type={
                        ['gt', 'gte', 'lt', 'lte'].includes(condition.operator) ? 'number' : 'text'
                      }
                      step="any"
                      value={condition.value}
                      onChange={(event) =>
                        field.handleChange((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, value: event.target.value } : item,
                          ),
                        )
                      }
                      placeholder={
                        condition.operator === 'in' || condition.operator === 'notIn'
                          ? 'value1, value2, value3'
                          : condition.operator.startsWith('version')
                            ? '1.0.0'
                            : 'Enter value'
                      }
                      required
                      className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-primary"
                    />
                  )}

                  {(condition.operator === 'in' || condition.operator === 'notIn') && (
                    <p className="text-xs text-muted-foreground">
                      Separate multiple values with commas.
                    </p>
                  )}
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() =>
                field.pushValue({
                  operator: 'equals',
                  attribute: '',
                  value: '',
                })
              }
              className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-md border border-border px-3 text-xs font-medium hover:bg-muted"
            >
              <Plus size={14} />
              Add condition
            </button>
          </div>
        )}
      </form.Field>

      {formError && <p className="text-sm text-destructive">{formError}</p>}

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <button
          type="button"
          onClick={onCancel}
          disabled={isPending}
          className="h-9 cursor-pointer rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted disabled:opacity-50"
        >
          Cancel
        </button>

        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <button
              type="submit"
              disabled={isSubmitting || isPending}
              className="h-9 cursor-pointer rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting || isPending ? 'Saving...' : isEditing ? 'Save changes' : 'Create rule'}
            </button>
          )}
        </form.Subscribe>
      </div>
    </form>
  );
}

export function RuleManagement({
  organizationId,
  projectId,
  environmentId,
  flagKey,
  hasConfig,
  rules,
}: RuleManagementProps) {
  const queryClient = useQueryClient();

  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [deletingRuleId, setDeletingRuleId] = useState<string | null>(null);
  const [apiError, setApiError] = useState('');

  const closeForm = () => {
    setIsCreating(false);
    setEditingRuleId(null);
    setApiError('');
  };
  const saveMutation = useMutation({
    mutationFn: async (values: {
      ruleId: string | null;
      priority: number;
      conditions: Condition[];
      value: boolean;
    }) => {
      const payload = {
        priority: values.priority,
        conditions: values.conditions,
        value: values.value,
      };

      if (values.ruleId) {
        await updateRule(organizationId, projectId, environmentId, flagKey, values.ruleId, payload);
        return;
      }

      await createRule(organizationId, projectId, environmentId, flagKey, payload);
    },

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['dashboard'],
      });

      setApiError('');
      closeForm();
    },

    onError: (error) => {
      setApiError(getApiError(error, 'Unable to save rule. Please try again.'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (ruleId: string) =>
      deleteRule(organizationId, projectId, environmentId, flagKey, ruleId),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['dashboard'],
      });

      setDeletingRuleId(null);
      setApiError('');
    },
  });

  const openCreateForm = () => {
    setEditingRuleId(null);
    setIsCreating(true);
    setApiError('');
  };

  const openEditForm = (rule: FlagRuleResponse) => {
    setIsCreating(false);
    setEditingRuleId(rule.id);
    setApiError('');
  };

  const editingRule = rules.find((rule) => rule.id === editingRuleId);
  const deletingRule = rules.find((rule) => rule.id === deletingRuleId);
  const isFormOpen = isCreating || editingRuleId !== null;

  const initialValues: RuleFormValues = editingRule
    ? {
        priority: String(editingRule.priority),
        value: editingRule.value,
        conditions: editingRule.conditions.map(toDraft),
      }
    : {
        priority: String(rules.length + 1),
        value: true,
        conditions: [
          {
            operator: 'equals',
            attribute: '',
            value: '',
          },
        ],
      };

  return (
    <section className="w-full max-w-2xl space-y-5 rounded-xl border border-border bg-card p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold">Targeting rules</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Define conditions that determine the value returned by this flag. Rules are evaluated in
            ascending priority order.
          </p>
        </div>

        {hasConfig && (
          <Can organizationId={organizationId} permission="rule:create">
            <button
              type="button"
              onClick={openCreateForm}
              disabled={isFormOpen}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={16} />
              Add rule
            </button>
          </Can>
        )}
      </div>

      {!hasConfig ? (
        <div className="rounded-lg bg-muted/40 p-4">
          <p className="text-sm font-medium">Environment configuration required</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Configure this flag in the selected environment before adding targeting rules.
          </p>
        </div>
      ) : (
        <>
          {apiError && (
            <div className="rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2">
              <p className="text-sm text-destructive">{apiError}</p>
            </div>
          )}

          {rules.length === 0 && !isFormOpen && (
            <div className="rounded-lg bg-muted/40 p-4">
              <p className="text-sm font-medium">No targeting rules</p>
              <p className="mt-1 text-sm text-muted-foreground">
                This flag currently uses its default value for every evaluation.
              </p>
            </div>
          )}

          <div className="space-y-3">
            {[...rules]
              .sort((a, b) => a.priority - b.priority)
              .map((rule) => (
                <div key={rule.id} className="rounded-lg border border-border p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold">Rule {rule.priority}</span>
                        <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                          Returns {rule.value ? 'True' : 'False'}
                        </span>
                      </div>

                      <div className="space-y-1">
                        {rule.conditions.map((condition, index) => (
                          <p
                            key={`${rule.id}-${index}`}
                            className="break-all font-mono text-xs text-muted-foreground"
                          >
                            {index > 0 && <span className="font-semibold">AND </span>}
                            {formatCondition(condition)}
                          </p>
                        ))}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Can organizationId={organizationId} permission="rule:edit">
                        <button
                          type="button"
                          aria-label={`Edit rule ${rule.priority}`}
                          onClick={() => openEditForm(rule)}
                          disabled={isFormOpen || saveMutation.isPending}
                          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
                        >
                          <Pencil size={15} />
                        </button>
                      </Can>

                      <Can organizationId={organizationId} permission="rule:delete">
                        <button
                          type="button"
                          aria-label={`Delete rule ${rule.priority}`}
                          onClick={() => {
                            deleteMutation.reset();
                            setDeletingRuleId(rule.id);
                          }}
                          disabled={deleteMutation.isPending || isFormOpen}
                          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                        >
                          <Trash2 size={15} />
                        </button>
                      </Can>
                    </div>
                  </div>
                </div>
              ))}
          </div>

          {isFormOpen && (
            <RuleEditor
              key={editingRuleId ?? 'new-rule'}
              initialValues={initialValues}
              isEditing={editingRuleId !== null}
              isPending={saveMutation.isPending}
              existingPriorities={rules
                .filter((rule) => rule.id !== editingRuleId)
                .map((rule) => rule.priority)}
              onCancel={closeForm}
              onSave={async (values) => {
                setApiError('');

                await saveMutation.mutateAsync({
                  ruleId: editingRuleId,
                  ...values,
                });
              }}
            />
          )}
        </>
      )}
      <AlertDialog.Root
        open={deletingRuleId !== null}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) {
            setDeletingRuleId(null);
          }
        }}
      >
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/50" />

          <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-xl">
            <AlertDialog.Title className="text-lg font-semibold text-foreground">
              Delete rule?
            </AlertDialog.Title>

            <AlertDialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
              This will permanently delete rule{' '}
              <span className="font-medium text-foreground">{deletingRule?.priority}</span>. This
              action cannot be undone.
            </AlertDialog.Description>

            {deleteMutation.isError && (
              <p className="mt-4 text-sm text-destructive">
                {getApiError(deleteMutation.error, 'Unable to delete rule.')}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-2">
              <AlertDialog.Cancel asChild>
                <button
                  type="button"
                  disabled={deleteMutation.isPending}
                  className="h-9 cursor-pointer rounded-lg border border-border px-4 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
                >
                  Cancel
                </button>
              </AlertDialog.Cancel>

              <button
                type="button"
                onClick={() => {
                  if (deletingRuleId) {
                    deleteMutation.mutate(deletingRuleId);
                  }
                }}
                disabled={deleteMutation.isPending || !deletingRuleId}
                className="h-9 cursor-pointer rounded-lg bg-destructive px-4 text-sm font-medium text-white transition-colors hover:bg-destructive/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete rule'}
              </button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </section>
  );
}
