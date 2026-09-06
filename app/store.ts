import { configureStore, createSlice, PayloadAction } from "@reduxjs/toolkit";

export type User = { id: string; name: string; email: string; initials: string; color: string };
export type Role = "owner" | "admin" | "member" | "viewer";
export type Workspace = { id: string; name: string; icon: string; color: string; defaultView: string; memberIds: string[]; memberRoles?: Record<string, Role> };
export type ProjectView = "kanban" | "list" | "calendar";
export type Project = { id: string; workspaceId: string; name: string; icon: string; color: string; description: string; memberIds: string[]; taskNames: string[]; archived: boolean; lastView: ProjectView; columns: string[] };
export type TaskStatus = "todo" | "in-progress" | "done";
export type TaskPriority = "low" | "medium" | "high";
export type TaskAttachment = { name: string; type: string; data: string };
export type Task = { id: string; workspaceId: string; projectId: string; parentId: string | null; title: string; description: string; status: TaskStatus; column?: string; priority: TaskPriority; dueDate: string; assigneeId: string | null; labels: string[]; attachments: TaskAttachment[]; createdAt?: string };
export type ActivityAction = "created" | "edited" | "status changed" | "commented" | "live update";
export type Activity = { id: string; workspaceId: string; projectId: string; taskId: string | null; action: ActivityAction; actorId: string; detail: string; createdAt: string };
export type Comment = { id: string; taskId: string; authorId: string; body: string; createdAt: string; updatedAt?: string };
export type NotificationType = "assignment" | "mention" | "due";
export type Notification = { id: string; type: NotificationType; userId: string; title: string; detail: string; taskId?: string; read: boolean; createdAt: string };

export const mockUsers: User[] = [
  { id: "maya", name: "Maya Chen", email: "maya@northstar.co", initials: "MC", color: "#e67b62" },
  { id: "jonah", name: "Jonah Williams", email: "jonah@northstar.co", initials: "JW", color: "#6a9d92" },
  { id: "alina", name: "Alina Stone", email: "alina@northstar.co", initials: "AS", color: "#d8a447" },
];

export const initialWorkspaces: Workspace[] = [
  { id: "northstar", name: "Northstar Studio", icon: "✦", color: "#19312f", defaultView: "Overview", memberIds: ["maya", "jonah", "alina"], memberRoles: { maya: "owner", jonah: "admin", alina: "member" } },
  { id: "field-notes", name: "Field Notes", icon: "◒", color: "#b85f4e", defaultView: "My tasks", memberIds: ["maya", "alina"], memberRoles: { maya: "owner", alina: "member" } },
];

export const initialProjects: Project[] = [
  { id: "website-refresh", workspaceId: "northstar", name: "Website refresh", icon: "◈", color: "#ea765f", description: "A clearer, warmer home for the Northstar brand.", memberIds: ["maya", "jonah"], taskNames: ["Review homepage concepts", "Finalize type scale"], archived: false, lastView: "kanban", columns: ["todo", "in-progress", "done"] },
  { id: "q4-launch", workspaceId: "northstar", name: "Q4 launch plan", icon: "↗", color: "#4b8f83", description: "Coordinate the launch story across every channel.", memberIds: ["maya", "alina"], taskNames: ["Outline launch announcement", "Draft campaign calendar"], archived: false, lastView: "list", columns: ["todo", "in-progress", "done"] },
  { id: "customer-interviews", workspaceId: "northstar", name: "Customer interviews", icon: "◎", color: "#d39c40", description: "Turn conversations into a sharper product direction.", memberIds: ["jonah", "alina"], taskNames: ["Send interview follow-up"], archived: false, lastView: "calendar", columns: ["todo", "in-progress", "done"] },
  { id: "field-research", workspaceId: "field-notes", name: "Field research", icon: "◒", color: "#b85f4e", description: "Capture patterns from the people closest to the work.", memberIds: ["maya", "alina"], taskNames: ["Book first research session"], archived: false, lastView: "kanban", columns: ["todo", "in-progress", "done"] },
];

export const initialTasks: Task[] = [
  { id: "task-homepage", workspaceId: "northstar", projectId: "website-refresh", parentId: null, title: "Review homepage concepts", description: "Choose the direction that best supports the new brand system.", status: "in-progress", priority: "high", dueDate: "2025-09-10", assigneeId: "maya", labels: ["design", "review"], attachments: [] },
  { id: "task-homepage-notes", workspaceId: "northstar", projectId: "website-refresh", parentId: "task-homepage", title: "Collect stakeholder notes", description: "", status: "todo", priority: "medium", dueDate: "2025-09-09", assigneeId: "jonah", labels: ["review"], attachments: [] },
  { id: "task-interview", workspaceId: "northstar", projectId: "customer-interviews", parentId: null, title: "Send interview follow-up", description: "Share the thank-you note and next steps with the research group.", status: "todo", priority: "medium", dueDate: "2025-09-08", assigneeId: "alina", labels: ["research"], attachments: [] },
  { id: "task-launch", workspaceId: "northstar", projectId: "q4-launch", parentId: null, title: "Outline launch announcement", description: "", status: "done", priority: "high", dueDate: "2025-09-12", assigneeId: "maya", labels: ["writing"], attachments: [] },
  { id: "task-field", workspaceId: "field-notes", projectId: "field-research", parentId: null, title: "Book first research session", description: "", status: "todo", priority: "medium", dueDate: "2025-09-15", assigneeId: "maya", labels: ["research"], attachments: [] },
];

export const initialActivities: Activity[] = initialTasks.map((task, index) => ({ id: `activity-${task.id}`, workspaceId: task.workspaceId, projectId: task.projectId, taskId: task.id, action: "created", actorId: task.assigneeId ?? "maya", detail: `created ${task.title}`, createdAt: new Date(Date.now() - (initialTasks.length - index) * 3600000).toISOString() }));
export const initialNotifications: Notification[] = [{ id: "notification-welcome", type: "assignment", userId: "maya", title: "Task assigned", detail: "You are assigned to Review homepage concepts.", taskId: "task-homepage", read: false, createdAt: new Date().toISOString() }];

type SessionState = { user: User | null; hydrated: boolean; workspaces: Workspace[]; activeWorkspaceId: string; projects: Project[]; tasks: Task[]; activities: Activity[]; comments: Comment[]; taskHistory: { past: Task[][]; future: Task[][] }; notifications: Notification[]; notificationPreferences: Record<NotificationType, boolean> };
const initialState: SessionState = { user: null, hydrated: false, workspaces: initialWorkspaces, activeWorkspaceId: initialWorkspaces[0].id, projects: initialProjects, tasks: initialTasks, activities: initialActivities, comments: [], taskHistory: { past: [], future: [] }, notifications: initialNotifications, notificationPreferences: { assignment: true, mention: true, due: true } };

const sessionSlice = createSlice({
  name: "session",
  initialState,
  reducers: {
    hydrate: (state, action: PayloadAction<User | null>) => { state.user = action.payload; state.hydrated = true; },
    signIn: (state, action: PayloadAction<User>) => { state.user = action.payload; },
    updateProfile: (state, action: PayloadAction<Pick<User, "name" | "email">>) => {
      if (state.user) state.user = { ...state.user, ...action.payload, initials: action.payload.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase() };
    },
    signOut: (state) => { state.user = null; },
    hydrateWorkspaces: (state, action: PayloadAction<{ workspaces: Workspace[]; activeWorkspaceId: string }>) => {
      state.workspaces = (action.payload.workspaces.length ? action.payload.workspaces : initialWorkspaces).map((workspace) => ({ ...workspace, memberRoles: workspace.memberRoles ?? Object.fromEntries(workspace.memberIds.map((id, index) => [id, index === 0 ? "owner" : "member"])) as Record<string, Role> }));
      state.activeWorkspaceId = action.payload.activeWorkspaceId || state.workspaces[0].id;
    },
    switchWorkspace: (state, action: PayloadAction<string>) => { state.activeWorkspaceId = action.payload; },
    createWorkspace: (state, action: PayloadAction<Pick<Workspace, "name" | "icon" | "color" | "defaultView"> & { memberIds: string[] }>) => {
      const workspace = { ...action.payload, id: `workspace-${Date.now()}` };
      state.workspaces.push(workspace);
      state.activeWorkspaceId = workspace.id;
    },
    renameWorkspace: (state, action: PayloadAction<{ id: string; name: string }>) => {
      const workspace = state.workspaces.find((item) => item.id === action.payload.id);
      if (workspace) workspace.name = action.payload.name;
    },
    updateWorkspaceSettings: (state, action: PayloadAction<{ id: string; icon: string; color: string; defaultView: string }>) => {
      const workspace = state.workspaces.find((item) => item.id === action.payload.id);
      if (workspace) Object.assign(workspace, action.payload);
    },
    deleteWorkspace: (state, action: PayloadAction<string>) => {
      if (state.workspaces.length <= 1) return;
      state.workspaces = state.workspaces.filter((workspace) => workspace.id !== action.payload);
      state.projects = state.projects.filter((project) => project.workspaceId !== action.payload);
      state.tasks = state.tasks.filter((task) => task.workspaceId !== action.payload);
      if (state.activeWorkspaceId === action.payload) state.activeWorkspaceId = state.workspaces[0].id;
    },
    inviteMember: (state, action: PayloadAction<{ workspaceId: string; userId: string }>) => {
      const workspace = state.workspaces.find((item) => item.id === action.payload.workspaceId);
      if (workspace && !workspace.memberIds.includes(action.payload.userId)) { workspace.memberIds.push(action.payload.userId); workspace.memberRoles = { ...workspace.memberRoles, [action.payload.userId]: "member" }; }
    },
    setMemberRole: (state, action: PayloadAction<{ workspaceId: string; userId: string; role: Role }>) => { const workspace = state.workspaces.find((item) => item.id === action.payload.workspaceId); if (workspace && workspace.memberIds.includes(action.payload.userId)) workspace.memberRoles = { ...workspace.memberRoles, [action.payload.userId]: action.payload.role }; },
    hydrateProjects: (state, action: PayloadAction<Project[]>) => { state.projects = (action.payload.length ? action.payload : initialProjects).map((project) => ({ ...project, lastView: project.lastView ?? "kanban", columns: project.columns?.length ? project.columns : ["todo", "in-progress", "done"] })); },
    createProject: (state, action: PayloadAction<Omit<Project, "id" | "archived" | "lastView" | "columns"> & Partial<Pick<Project, "lastView" | "columns">>>) => {
      const projectId = `project-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      state.projects.push({ ...action.payload, id: projectId, archived: false, lastView: action.payload.lastView ?? "kanban", columns: action.payload.columns?.length ? action.payload.columns : ["todo", "in-progress", "done"] });
      action.payload.taskNames.forEach((title, index) => state.tasks.push({ id: `${projectId}-task-${index}`, workspaceId: action.payload.workspaceId, projectId, parentId: null, title, description: "", status: "todo", priority: "medium", dueDate: "", assigneeId: action.payload.memberIds[0] ?? null, labels: [], attachments: [] }));
    },
    updateProject: (state, action: PayloadAction<Pick<Project, "id" | "name" | "icon" | "color" | "description" | "memberIds">>) => {
      const project = state.projects.find((item) => item.id === action.payload.id);
      if (project) Object.assign(project, action.payload);
    },
    updateProjectView: (state, action: PayloadAction<{ id: string; lastView?: ProjectView; columns?: string[] }>) => { const project = state.projects.find((item) => item.id === action.payload.id); if (project) { if (action.payload.lastView) project.lastView = action.payload.lastView; if (action.payload.columns?.length) project.columns = action.payload.columns; } },
    archiveProject: (state, action: PayloadAction<string>) => { const project = state.projects.find((item) => item.id === action.payload); if (project) project.archived = true; },
    restoreProject: (state, action: PayloadAction<string>) => { const project = state.projects.find((item) => item.id === action.payload); if (project) project.archived = false; },
    deleteProject: (state, action: PayloadAction<string>) => { state.projects = state.projects.filter((item) => item.id !== action.payload); state.tasks = state.tasks.filter((task) => task.projectId !== action.payload); },
    hydrateTasks: (state, action: PayloadAction<Task[]>) => { state.tasks = action.payload.length ? action.payload : initialTasks; },
    hydrateActivity: (state, action: PayloadAction<{ activities: Activity[]; comments: Comment[] }>) => { state.activities = action.payload.activities; state.comments = action.payload.comments; },
    hydrateNotifications: (state, action: PayloadAction<{ notifications: Notification[]; preferences: Record<NotificationType, boolean> }>) => { state.notifications = action.payload.notifications; state.notificationPreferences = action.payload.preferences; },
    addNotification: (state, action: PayloadAction<Omit<Notification, "id" | "createdAt" | "read">>) => { if (state.notificationPreferences[action.payload.type]) state.notifications.unshift({ ...action.payload, id: `notification-${Date.now()}`, read: false, createdAt: new Date().toISOString() }); },
    markNotificationRead: (state, action: PayloadAction<string>) => { const item = state.notifications.find((notification) => notification.id === action.payload); if (item) item.read = true; },
    markAllNotificationsRead: (state) => { state.notifications.forEach((notification) => { notification.read = true; }); },
    setNotificationPreference: (state, action: PayloadAction<{ type: NotificationType; enabled: boolean }>) => { state.notificationPreferences[action.payload.type] = action.payload.enabled; },
    snapshotTasks: (state) => { state.taskHistory.past.push(state.tasks.map((task) => ({ ...task, labels: [...task.labels], attachments: [...task.attachments] }))); if (state.taskHistory.past.length > 30) state.taskHistory.past.shift(); state.taskHistory.future = []; },
    undoTasks: (state) => { const previous = state.taskHistory.past.pop(); if (!previous) return; state.taskHistory.future.unshift(state.tasks.map((task) => ({ ...task, labels: [...task.labels], attachments: [...task.attachments] }))); state.tasks = previous; },
    redoTasks: (state) => { const next = state.taskHistory.future.shift(); if (!next) return; state.taskHistory.past.push(state.tasks.map((task) => ({ ...task, labels: [...task.labels], attachments: [...task.attachments] }))); state.tasks = next; },
    addActivity: (state, action: PayloadAction<Omit<Activity, "id" | "createdAt" | "actorId"> & Partial<Pick<Activity, "actorId" | "createdAt">>>) => { state.activities.unshift({ ...action.payload, id: `activity-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, actorId: action.payload.actorId ?? state.user?.id ?? "maya", createdAt: action.payload.createdAt ?? new Date().toISOString() }); },
    createTask: (state, action: PayloadAction<Omit<Task, "id">>) => { const task = { ...action.payload, id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, createdAt: action.payload.createdAt ?? new Date().toISOString() }; state.tasks.push(task); state.activities.unshift({ id: `activity-${Date.now()}`, workspaceId: task.workspaceId, projectId: task.projectId, taskId: task.id, action: "created", actorId: state.user?.id ?? "maya", detail: `created ${task.title}`, createdAt: new Date().toISOString() }); if (task.assigneeId) state.notifications.unshift({ id: `notification-${Date.now()}`, type: "assignment", userId: task.assigneeId, title: "Task assigned", detail: `You were assigned to ${task.title}.`, taskId: task.id, read: false, createdAt: new Date().toISOString() }); },
    updateTask: (state, action: PayloadAction<Task>) => { const task = state.tasks.find((item) => item.id === action.payload.id); if (task) { const statusChanged = task.status !== action.payload.status; Object.assign(task, action.payload); state.activities.unshift({ id: `activity-${Date.now()}`, workspaceId: task.workspaceId, projectId: task.projectId, taskId: task.id, action: statusChanged ? "status changed" : "edited", actorId: state.user?.id ?? "maya", detail: statusChanged ? `changed status of ${task.title} to ${task.status}` : `edited ${task.title}`, createdAt: new Date().toISOString() }); } },
    deleteTask: (state, action: PayloadAction<string>) => {
      const ids = new Set([action.payload]);
      let changed = true;
      while (changed) { changed = false; state.tasks.forEach((task) => { if (task.parentId && ids.has(task.parentId) && !ids.has(task.id)) { ids.add(task.id); changed = true; } }); }
      state.tasks = state.tasks.filter((task) => !ids.has(task.id));
    },
    duplicateTask: (state, action: PayloadAction<string>) => {
      const original = state.tasks.find((item) => item.id === action.payload);
      if (original) state.tasks.push({ ...original, id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, title: `${original.title} copy`, status: "todo", attachments: [...original.attachments], labels: [...original.labels] });
    },
    toggleTaskStatus: (state, action: PayloadAction<string>) => { const task = state.tasks.find((item) => item.id === action.payload); if (task) { task.status = task.status === "done" ? "todo" : "done"; state.activities.unshift({ id: `activity-${Date.now()}`, workspaceId: task.workspaceId, projectId: task.projectId, taskId: task.id, action: "status changed", actorId: state.user?.id ?? "maya", detail: `changed status of ${task.title} to ${task.status}`, createdAt: new Date().toISOString() }); } },
    bulkUpdateTasks: (state, action: PayloadAction<{ ids: string[]; status?: TaskStatus; assigneeId?: string | null }>) => { state.tasks.forEach((task) => { if (action.payload.ids.includes(task.id)) { const previousStatus = task.status; if (action.payload.status) task.status = action.payload.status; if (action.payload.assigneeId !== undefined) task.assigneeId = action.payload.assigneeId; if (previousStatus !== task.status) state.activities.unshift({ id: `activity-${Date.now()}-${task.id}`, workspaceId: task.workspaceId, projectId: task.projectId, taskId: task.id, action: "status changed", actorId: state.user?.id ?? "maya", detail: `changed status of ${task.title} to ${task.status}`, createdAt: new Date().toISOString() }); } }); },
    bulkDeleteTasks: (state, action: PayloadAction<string[]>) => {
      const ids = new Set(action.payload);
      let changed = true;
      while (changed) { changed = false; state.tasks.forEach((task) => { if (task.parentId && ids.has(task.parentId) && !ids.has(task.id)) { ids.add(task.id); changed = true; } }); }
      state.tasks = state.tasks.filter((task) => !ids.has(task.id));
    },
    addComment: (state, action: PayloadAction<{ taskId: string; body: string }>) => { const task = state.tasks.find((item) => item.id === action.payload.taskId); if (!task) return; const comment = { id: `comment-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, taskId: task.id, authorId: state.user?.id ?? "maya", body: action.payload.body, createdAt: new Date().toISOString() }; state.comments.push(comment); state.activities.unshift({ id: `activity-${Date.now()}`, workspaceId: task.workspaceId, projectId: task.projectId, taskId: task.id, action: "commented", actorId: comment.authorId, detail: `commented on ${task.title}`, createdAt: comment.createdAt }); const mentioned = mockUsers.find((member) => action.payload.body.toLowerCase().includes(`@${member.name.toLowerCase()}`)); if (mentioned && mentioned.id !== comment.authorId) state.notifications.unshift({ id: `notification-${Date.now()}`, type: "mention", userId: mentioned.id, title: "You were mentioned", detail: `${comment.authorId} mentioned you on ${task.title}.`, taskId: task.id, read: false, createdAt: comment.createdAt }); },
    updateComment: (state, action: PayloadAction<{ id: string; body: string }>) => { const comment = state.comments.find((item) => item.id === action.payload.id); if (comment && comment.authorId === state.user?.id) { comment.body = action.payload.body; comment.updatedAt = new Date().toISOString(); } },
    deleteComment: (state, action: PayloadAction<string>) => { const comment = state.comments.find((item) => item.id === action.payload); if (comment && comment.authorId === state.user?.id) state.comments = state.comments.filter((item) => item.id !== action.payload); },
  },
});

export const { hydrate, hydrateWorkspaces, signIn, updateProfile, signOut, switchWorkspace, createWorkspace, renameWorkspace, updateWorkspaceSettings, deleteWorkspace, inviteMember, setMemberRole, hydrateProjects, createProject, updateProject, updateProjectView, archiveProject, restoreProject, deleteProject, hydrateTasks, hydrateActivity, addActivity, createTask, updateTask, deleteTask, duplicateTask, toggleTaskStatus, bulkUpdateTasks, bulkDeleteTasks, addComment, updateComment, deleteComment, hydrateNotifications, addNotification, markNotificationRead, markAllNotificationsRead, setNotificationPreference, snapshotTasks, undoTasks, redoTasks } = sessionSlice.actions;
export const store = configureStore({ reducer: { session: sessionSlice.reducer } });
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
