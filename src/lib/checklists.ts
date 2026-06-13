import { defaultChecklistTemplates, getFallbackGroups } from "../data/defaultChecklistTemplates";
import type {
  ChecklistAnswerInput,
  ChecklistTemplate,
  IssuePriority,
  IssueRecord,
  Profile,
  SafetyTileGroup,
} from "../types";
import { isSupabaseConfigured, supabase } from "./supabase";

type ChecklistTemplateRow = {
  id: string;
  slug: string;
  title: string;
  description: string;
  group_id: string;
  group_title: string;
  group_description: string;
  group_icon: string;
  group_variant: string;
  icon: string;
  variant: string;
  display_order: number;
  creates_issue: boolean;
  checklist_sections?: Array<{
    id: string;
    title: string;
    display_order: number;
    checklist_items?: Array<{
      id: string;
      prompt: string;
      display_order: number;
      requires_issue_on_fail: boolean;
    }>;
  }>;
};

export async function loadChecklistTemplates() {
  if (!isSupabaseConfigured || !supabase) {
    return defaultChecklistTemplates;
  }

  const { data, error } = await supabase
    .from("checklist_templates")
    .select(
      "*, checklist_sections(*, checklist_items(*))",
    )
    .eq("is_active", true)
    .order("display_order", { ascending: true });

  if (error || !data?.length) {
    return defaultChecklistTemplates;
  }

  return (data as ChecklistTemplateRow[])
    .map(mapTemplateRow)
    .sort((a, b) => a.displayOrder - b.displayOrder);
}

export function deriveGroups(templates: ChecklistTemplate[]): SafetyTileGroup[] {
  if (!templates.length) {
    return getFallbackGroups();
  }

  const groups = new Map<string, SafetyTileGroup>();

  for (const template of templates) {
    if (!groups.has(template.groupId)) {
      groups.set(template.groupId, {
        id: template.groupId,
        heading: template.groupTitle,
        description: template.groupDescription,
        icon: template.groupIcon,
        variant: template.groupVariant,
      });
    }
  }

  return Array.from(groups.values());
}

export async function loadChecklistTemplate(slug: string) {
  const templates = await loadChecklistTemplates();

  return templates.find((template) => template.slug === slug) ?? null;
}

export async function submitChecklist({
  template,
  profile,
  answers,
  generalNotes,
}: {
  template: ChecklistTemplate;
  profile: Profile;
  answers: ChecklistAnswerInput[];
  generalNotes: string;
}) {
  const failedAnswers = answers.filter((answer) => answer.response === "fail");
  const createsIssue = template.createsIssue || failedAnswers.length > 0;
  const status = createsIssue ? "needs_follow_up" : "submitted";

  if (!isSupabaseConfigured || !supabase || isLocalDemoProfile(profile)) {
    return {
      submissionId: `local-${Date.now()}`,
      issuesCreated: createsIssue ? Math.max(1, failedAnswers.length) : 0,
    };
  }

  const { data: submission, error: submissionError } = await supabase
    .from("checklist_submissions")
    .insert({
      template_id: isUuid(template.id) ? template.id : null,
      template_slug: template.slug,
      template_title: template.title,
      user_id: profile.id,
      operator_name: profile.fullName,
      status,
      notes: generalNotes,
    })
    .select("id")
    .single();

  if (submissionError) {
    throw submissionError;
  }

  const answerRows = answers.map((answer) => ({
    submission_id: submission.id,
    item_id: isUuid(answer.itemId) ? answer.itemId : null,
    prompt: answer.prompt,
    response: answer.response,
    notes: answer.notes,
    creates_issue: answer.response === "fail" && answer.requiresIssueOnFail,
  }));

  if (answerRows.length) {
    const { error: answersError } = await supabase
      .from("checklist_answers")
      .insert(answerRows);

    if (answersError) {
      throw answersError;
    }
  }

  let issuesCreated = 0;

  if (createsIssue) {
    const issueRows =
      failedAnswers.length > 0
        ? failedAnswers.map((answer) => ({
            title: `${template.title}: ${answer.prompt}`,
            description: answer.notes || generalNotes || null,
            priority: issuePriorityForTemplate(template.slug),
            status: "open",
            source_submission_id: submission.id,
            source_template_slug: template.slug,
            created_by: profile.id,
            created_by_name: profile.fullName,
          }))
        : [
            {
              title: `${template.title} from ${profile.fullName}`,
              description: generalNotes || "Operator reported a fault or follow-up item.",
              priority: issuePriorityForTemplate(template.slug),
              status: "open",
              source_submission_id: submission.id,
              source_template_slug: template.slug,
              created_by: profile.id,
              created_by_name: profile.fullName,
            },
          ];

    const { data: issues, error: issueError } = await supabase
      .from("issues")
      .insert(issueRows)
      .select("id");

    if (issueError) {
      throw issueError;
    }

    issuesCreated = issues?.length ?? 0;

    await supabase.from("notification_events").insert(
      (issues ?? []).map((issue) => ({
        event_type: "issue_created",
        issue_id: issue.id,
        status: "queued",
      })),
    );

    for (const issue of issues ?? []) {
      await supabase.functions.invoke("send-notification", {
        body: { eventType: "issue_created", issueId: issue.id },
      });
    }
  }

  return { submissionId: submission.id as string, issuesCreated };
}

export async function loadIssues(profile: Profile) {
  if (!isSupabaseConfigured || !supabase) {
    return [] as IssueRecord[];
  }

  let query = supabase
    .from("issues")
    .select(
      "id,title,description,status,priority,created_at,created_by_name,assigned_to_name,source_template_slug",
    )
    .order("created_at", { ascending: false });

  if (profile.role === "operator") {
    query = query.eq("created_by", profile.id);
  }

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  return (data ?? []).map((issue) => ({
    id: issue.id,
    title: issue.title,
    description: issue.description,
    status: issue.status,
    priority: issue.priority,
    createdAt: issue.created_at,
    createdByName: issue.created_by_name,
    assignedToName: issue.assigned_to_name,
    sourceTemplateSlug: issue.source_template_slug,
  })) as IssueRecord[];
}

export async function updateIssueStatus(issueId: string, status: string, profile: Profile) {
  if (!isSupabaseConfigured || !supabase) {
    return;
  }

  const { error } = await supabase
    .from("issues")
    .update({
      status,
      resolved_at: status === "resolved" || status === "closed" ? new Date().toISOString() : null,
    })
    .eq("id", issueId);

  if (error) {
    throw error;
  }

  await supabase.from("issue_updates").insert({
    issue_id: issueId,
    user_id: profile.id,
    user_name: profile.fullName,
    note: `Status changed to ${status.replace("_", " ")}.`,
  });
}

export async function loadAdminRecords() {
  if (!isSupabaseConfigured || !supabase) {
    return { templates: [], submissions: [], issues: [] };
  }

  const [templates, submissions, issues] = await Promise.all([
    supabase
      .from("checklist_templates")
      .select("id,title,slug,is_active,display_order")
      .order("display_order"),
    supabase
      .from("checklist_submissions")
      .select("id,template_title,operator_name,status,submitted_at")
      .order("submitted_at", { ascending: false })
      .limit(25),
    supabase
      .from("issues")
      .select("id,title,status,priority,created_at")
      .order("created_at", { ascending: false })
      .limit(25),
  ]);

  if (templates.error) throw templates.error;
  if (submissions.error) throw submissions.error;
  if (issues.error) throw issues.error;

  return {
    templates: templates.data ?? [],
    submissions: submissions.data ?? [],
    issues: issues.data ?? [],
  };
}

function mapTemplateRow(row: ChecklistTemplateRow): ChecklistTemplate {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    groupId: row.group_id,
    groupTitle: row.group_title,
    groupDescription: row.group_description,
    groupIcon: row.group_icon as ChecklistTemplate["groupIcon"],
    groupVariant: row.group_variant as ChecklistTemplate["groupVariant"],
    icon: row.icon as ChecklistTemplate["icon"],
    variant: row.variant as ChecklistTemplate["variant"],
    displayOrder: row.display_order,
    createsIssue: row.creates_issue,
    sections: (row.checklist_sections ?? [])
      .sort((a, b) => a.display_order - b.display_order)
      .map((section) => ({
        id: section.id,
        title: section.title,
        displayOrder: section.display_order,
        items: (section.checklist_items ?? [])
          .sort((a, b) => a.display_order - b.display_order)
          .map((item) => ({
            id: item.id,
            prompt: item.prompt,
            displayOrder: item.display_order,
            requiresIssueOnFail: item.requires_issue_on_fail,
          })),
      })),
  };
}

function issuePriorityForTemplate(slug: string): IssuePriority {
  if (slug === "high-risk-area-check" || slug === "report-fault") {
    return "high";
  }

  return "medium";
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function isLocalDemoProfile(profile: Profile) {
  return profile.id.startsWith("local-") || profile.id.startsWith("public-");
}
