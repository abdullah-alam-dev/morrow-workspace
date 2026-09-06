"use client";

import React, { FormEvent, useEffect, useRef, useState } from "react";
import { Provider, useDispatch, useSelector } from "react-redux";
import {
  Activity,
  ActivityAction,
  addActivity,
  addComment,
  addNotification,
  AppDispatch,
  archiveProject,
  bulkDeleteTasks,
  bulkUpdateTasks,
  Comment,
  createProject,
  createTask,
  createWorkspace,
  deleteComment,
  deleteProject as deleteProjectAction,
  deleteTask,
  deleteWorkspace as deleteWorkspaceAction,
  duplicateTask,
  hydrate,
  hydrateActivity,
  hydrateNotifications,
  hydrateProjects,
  hydrateTasks,
  hydrateWorkspaces,
  inviteMember,
  markAllNotificationsRead,
  markNotificationRead,
  mockUsers,
  NotificationType,
  Project,
  ProjectView,
  redoTasks,
  renameWorkspace,
  restoreProject,
  Role,
  RootState,
  setMemberRole,
  setNotificationPreference,
  signIn,
  signOut,
  snapshotTasks,
  store,
  switchWorkspace,
  Task,
  TaskPriority,
  TaskStatus,
  toggleTaskStatus,
  undoTasks,
  updateComment,
  updateProfile,
  updateProject,
  updateProjectView,
  updateTask,
  updateWorkspaceSettings,
  User,
  Workspace,
} from "./store";

// ==========================================
// TYPES & CONSTANTS
// ==========================================

const projectTemplates = {
  Blank: [],
  "Website launch": ["Confirm launch goal", "Review homepage concepts", "Schedule launch review"],
  "Research sprint": ["Write research brief", "Book participant sessions", "Share insight summary"],
  "Content calendar": ["Gather campaign themes", "Draft publishing calendar", "Review final copy"],
};

type Confirmation = { title: string; message: string; confirm: () => void };

function requestConfirmation(detail: Confirmation) {
  window.dispatchEvent(new CustomEvent<Confirmation>("morrow:confirm", { detail }));
}

function workspaceRole(workspace: Workspace, userId: string): Role {
  return workspace.memberRoles?.[userId] ?? (workspace.memberIds[0] === userId ? "owner" : "member");
}

function canEditWorkspace(workspace: Workspace, userId: string) {
  return workspaceRole(workspace, userId) !== "viewer";
}

function localUsers(): User[] {
  let customUsers: User[] = [];
  if (typeof window === "undefined") return mockUsers;
  const savedCustomUsers = localStorage.getItem("morrow-custom-users");
  if (savedCustomUsers) {
    try {
      customUsers = JSON.parse(savedCustomUsers);
    } catch {
      customUsers = [];
    }
  }
  return [...mockUsers, ...customUsers].map((user) => {
    const saved = localStorage.getItem(`morrow-user-${user.id}`);
    if (!saved) return user;
    try {
      return { ...user, ...JSON.parse(saved) } as User;
    } catch {
      return user;
    }
  });
}

type ExportPayload = {
  version: 1;
  exportedAt: string;
  user: User | null;
  activeWorkspaceId: string;
  workspaces: Workspace[];
  projects: Project[];
  tasks: Task[];
  activities: RootState["session"]["activities"];
  comments: RootState["session"]["comments"];
  notifications: RootState["session"]["notifications"];
  notificationPreferences: RootState["session"]["notificationPreferences"];
};

// ==========================================
// ATOMIC AVATAR
// ==========================================

function Avatar({
  user,
  size = "normal",
  className = "",
}: {
  user: User;
  size?: "small" | "normal" | "large";
  className?: string;
}) {
  const sizeClasses = {
    small: "h-6 w-6 text-[10px]",
    normal: "h-8 w-8 text-xs",
    large: "h-11 w-11 text-sm",
  };
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white shadow-xs ${sizeClasses[size]} ${className}`}
      style={{ background: user.color }}
      title={`${user.name} (${user.email})`}
    >
      {user.initials}
    </span>
  );
}

// ==========================================
// LOGIN & SIGNUP SCREEN
// ==========================================

function Login() {
  const dispatch = useDispatch<AppDispatch>();
  const [email, setEmail] = useState("maya@northstar.co");
  const [password, setPassword] = useState("welcome");
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("login");

  function submit(event: FormEvent) {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    const users = localUsers();
    const found = users.find((user) => user.email.toLowerCase() === normalizedEmail);
    if (password.length < 4) {
      setError("Use a password with at least 4 characters.");
      return;
    }
    if (mode === "signup") {
      if (found) {
        setError("That email already has a local account. Sign in instead.");
        return;
      }
      const name = normalizedEmail.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
      const created: User = {
        id: `local-${Date.now()}`,
        name: name || "New member",
        email: normalizedEmail,
        initials: (name || "NM").split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase(),
        color: "#6b6cb0",
      };
      const customUsers = users.filter((user) => !mockUsers.some((mockUser) => mockUser.id === user.id));
      localStorage.setItem("morrow-custom-users", JSON.stringify([...customUsers, created]));
      localStorage.setItem("morrow-session", created.id);
      dispatch(signIn(created));
      return;
    }
    if (!found) {
      setError("Try one of the demo profiles with any 4+ character password.");
      return;
    }
    localStorage.setItem("morrow-session", found.id);
    dispatch(signIn(found));
  }

  return (
    <main className="noise grid min-h-screen lg:grid-cols-[1.1fr_.9fr]">
      <section className="relative hidden overflow-hidden bg-[#19312f] p-12 text-[#f7f5ef] lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 top-28 h-80 w-80 rounded-full border border-[#d9e6ce]/20" />
        <div className="absolute -right-8 top-44 h-56 w-56 rounded-full border border-[#d9e6ce]/15" />
        <div className="relative z-10 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ee725f] text-lg font-bold text-white shadow-md">
            m
          </span>
          <span className="text-xl font-semibold tracking-wide">morrow</span>
        </div>
        <div className="relative z-10 max-w-xl pb-12">
          <p className="mb-7 text-xs font-bold uppercase tracking-[.25em] text-[#d9e6ce]/70">
            A quieter way to work
          </p>
          <h1 className="serif text-6xl leading-[1.08]">Make space for the work that matters.</h1>
          <p className="mt-7 max-w-md text-lg leading-8 text-[#d9e6ce]/80">
            A gentle command center for ideas, projects, and the people bringing them to life.
          </p>
          <div className="mt-14 flex items-center gap-3">
            <span className="h-1.5 w-16 rounded-full bg-[#ee725f]" />
            <span className="h-1.5 w-8 rounded-full bg-[#d9e6ce]/35" />
            <span className="h-1.5 w-8 rounded-full bg-[#d9e6ce]/35" />
          </div>
        </div>
        <p className="relative z-10 text-xs text-[#d9e6ce]/60">© 2025 Morrow workspace manager</p>
      </section>

      <section className="flex min-h-screen items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ee725f] font-bold text-white shadow-sm">
              m
            </span>
            <span className="text-lg font-semibold tracking-wide">morrow</span>
          </div>

          <p className="mb-2 text-xs font-bold uppercase tracking-[.2em] text-[#ee725f]">
            {mode === "login" ? "Welcome back" : "Start fresh"}
          </p>
          <h2 className="serif text-4xl text-[#19312f] sm:text-5xl">
            {mode === "login" ? "Good to see you." : "Your work, in one place."}
          </h2>
          <p className="mt-3 text-sm leading-6 text-[#62716e]">
            {mode === "login"
              ? "Sign in to pick up right where you left off."
              : "Create your local workspace account in seconds."}
          </p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#62716e]">
              Email address
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                required
                className="mt-2 w-full rounded-xl border border-[#d6ddd6] bg-white px-4 py-3 text-sm text-[#19312f] outline-none transition focus:border-[#176b61] focus:ring-4 focus:ring-[#176b61]/10"
              />
            </label>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#62716e]">
              Password
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                required
                className="mt-2 w-full rounded-xl border border-[#d6ddd6] bg-white px-4 py-3 text-sm text-[#19312f] outline-none transition focus:border-[#176b61] focus:ring-4 focus:ring-[#176b61]/10"
              />
            </label>

            {error && <p className="text-xs font-semibold text-[#c35448]">{error}</p>}

            <button
              type="submit"
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#176b61] px-5 py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#12574f]"
            >
              <span>{mode === "login" ? "Enter workspace" : "Create workspace"}</span>
              <span>→</span>
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-[#62716e]">
            {mode === "login" ? "New to Morrow?" : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={() => {
                setMode(mode === "login" ? "signup" : "login");
                setError("");
              }}
              className="font-bold text-[#176b61] underline-offset-4 hover:underline"
            >
              {mode === "login" ? "Create an account" : "Sign in"}
            </button>
          </p>

          <div className="mt-8 border-t border-[#dfe5dc] pt-5">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#8b9791]">
              Instant demo access
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {mockUsers.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => {
                    setEmail(user.email);
                    setPassword("welcome");
                    setError("");
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-[#dfe5dc] bg-[#fbfaf6] px-3 py-1.5 text-xs font-medium text-[#31524b] transition hover:border-[#176b61] hover:bg-white"
                >
                  <Avatar user={user} size="small" />
                  <span>{user.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

// ==========================================
// MAIN DASHBOARD APPLICATION
// ==========================================

function MainApp() {
  const dispatch = useDispatch<AppDispatch>();
  const { user, workspaces, activeWorkspaceId, projects, tasks, activities, comments, notifications, notificationPreferences, taskHistory } = useSelector(
    (state: RootState) => state.session
  );
  const currentUser = user!;
  const activeWorkspace = workspaces.find((item) => item.id === activeWorkspaceId) ?? workspaces[0];
  const canEdit = canEditWorkspace(activeWorkspace, currentUser.id);
  const role: Role = workspaceRole(activeWorkspace, currentUser.id);
  const canManage = role === "owner" || role === "admin";
  const members = activeWorkspace.memberIds
    .map((id) => mockUsers.find((item) => item.id === id) || (user?.id === id ? user : null))
    .filter((item): item is User => Boolean(item));

  // Current tab navigation
  const [activeTab, setActiveTab] = useState<string>("Overview");

  // Overlays / Modals
  const [showWorkspaceMenu, setShowWorkspaceMenu] = useState(false);
  const [showWorkspaceModal, setShowWorkspaceModal] = useState<"settings" | "create" | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState<"new" | string | null>(null);
  const [showProjectModal, setShowProjectModal] = useState<"new" | string | null>(null);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchTab, setSearchTab] = useState<"search" | "access">("search");
  const [showDataModal, setShowDataModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settingsTab, setSettingsTab] = useState<"app" | "workspace" | "danger">("app");
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showHelpCenter, setShowHelpCenter] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Form states
  const [workspaceName, setWorkspaceName] = useState(activeWorkspace.name);
  const [workspaceIcon, setWorkspaceIcon] = useState(activeWorkspace.icon);
  const [workspaceColor, setWorkspaceColor] = useState(activeWorkspace.color);
  const [workspaceView, setWorkspaceView] = useState(activeWorkspace.defaultView);
  const [inviteId, setInviteId] = useState("");

  const [profileName, setProfileName] = useState(currentUser.name);
  const [profileEmail, setProfileEmail] = useState(currentUser.email);
  const [defaultAppView, setDefaultAppView] = useState("Overview");

  // Tasks state
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [taskStatus, setTaskStatus] = useState<TaskStatus>("todo");
  const [taskPriority, setTaskPriority] = useState<TaskPriority>("medium");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [taskAssigneeId, setTaskAssigneeId] = useState<string | null>(currentUser.id);
  const [taskProjectId, setTaskProjectId] = useState("");
  const [taskParentId, setTaskParentId] = useState<string | null>(null);
  const [taskLabels, setTaskLabels] = useState("");
  const [taskAttachments, setTaskAttachments] = useState<Task["attachments"]>([]);
  const [selectedTasks, setSelectedTasks] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<TaskStatus>("todo");
  const [bulkAssignee, setBulkAssignee] = useState<string>("keep");
  const [taskFilterStatus, setTaskFilterStatus] = useState<string>("all");

  // Projects state
  const [projectName, setProjectName] = useState("");
  const [projectIcon, setProjectIcon] = useState("◈");
  const [projectColor, setProjectColor] = useState("#ea765f");
  const [projectDescription, setProjectDescription] = useState("");
  const [projectMemberIds, setProjectMemberIds] = useState<string[]>([currentUser.id]);
  const [projectTemplate, setProjectTemplate] = useState<keyof typeof projectTemplates>("Blank");
  const [projectArchivedTab, setProjectArchivedTab] = useState(false);
  const [selectedDangerProjectId, setSelectedDangerProjectId] = useState("");

  // Views state
  const [viewProjectId, setViewProjectId] = useState<string>("");
  const [viewType, setViewType] = useState<ProjectView>("kanban");
  const [viewSort, setViewSort] = useState<keyof Task>("dueDate");
  const [viewAscending, setViewAscending] = useState(true);
  const [viewGroup, setViewGroup] = useState("none");
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [newColumnName, setNewColumnName] = useState("");

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [filterAssignee, setFilterAssignee] = useState("");
  const [filterLabel, setFilterLabel] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");
  const [filterSort, setFilterSort] = useState("dueDate");
  const [filterPresetName, setFilterPresetName] = useState("");
  const [filterPresets, setFilterPresets] = useState<Record<string, Record<string, string>>>({});

  // Collaboration state
  const [collabTab, setCollabTab] = useState<"activity" | "comments">("activity");
  const [collabProjectId, setCollabProjectId] = useState("");
  const [collabUserFilter, setCollabUserFilter] = useState("");
  const [collabActionFilter, setCollabActionFilter] = useState<ActivityAction | "">("");
  const [commentTaskId, setCommentTaskId] = useState("");
  const [commentBody, setCommentBody] = useState("");
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [mentionOpen, setMentionOpen] = useState(false);

  // Sync / Offline state
  const [isOnline, setIsOnline] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState("");
  const [lastSyncTime, setLastSyncTime] = useState("");

  // Theme & Toasts
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [toastMessage, setToastMessage] = useState("");
  const [notice, setNotice] = useState("");
  const seenActivityCount = useRef(activities.length);

  // Hydration state flags
  const [hydratedWorkspace, setHydratedWorkspace] = useState(false);
  const [hydratedProjects, setHydratedProjects] = useState(false);
  const [hydratedTasks, setHydratedTasks] = useState(false);
  const [hydratedCollaboration, setHydratedCollaboration] = useState(false);

  // ==========================================
  // INITIALIZATION & LIFECYCLE HOOKS
  // ==========================================

  useEffect(() => {
    // Workspaces
    const savedWs = localStorage.getItem("morrow-workspaces");
    if (savedWs) {
      try {
        dispatch(hydrateWorkspaces(JSON.parse(savedWs)));
      } catch {
        dispatch(hydrateWorkspaces({ workspaces: [], activeWorkspaceId: "" }));
      }
    }
    setHydratedWorkspace(true);

    // Projects
    const savedProj = localStorage.getItem("morrow-projects");
    if (savedProj) {
      try {
        dispatch(hydrateProjects(JSON.parse(savedProj)));
      } catch {
        dispatch(hydrateProjects([]));
      }
    }
    setHydratedProjects(true);

    // Tasks
    const savedTasks = localStorage.getItem("morrow-tasks");
    if (savedTasks) {
      try {
        dispatch(hydrateTasks(JSON.parse(savedTasks)));
      } catch {
        dispatch(hydrateTasks([]));
      }
    }
    setHydratedTasks(true);

    // Collaboration
    const savedCollab = localStorage.getItem("morrow-collaboration");
    if (savedCollab) {
      try {
        dispatch(hydrateActivity(JSON.parse(savedCollab)));
      } catch {
        dispatch(hydrateActivity({ activities: [], comments: [] }));
      }
    }
    setHydratedCollaboration(true);

    // Notifications
    const savedNotifs = localStorage.getItem("morrow-notifications");
    if (savedNotifs) {
      try {
        dispatch(hydrateNotifications(JSON.parse(savedNotifs)));
      } catch {
        /* use defaults */
      }
    }

    // Filter presets
    const savedPresets = localStorage.getItem("morrow-filter-presets");
    if (savedPresets) {
      try {
        setFilterPresets(JSON.parse(savedPresets));
      } catch {
        setFilterPresets({});
      }
    }

    // Default view preference
    const savedDefaultView = localStorage.getItem("morrow-default-view") || "Overview";
    setDefaultAppView(savedDefaultView);

    // Theme
    const savedTheme = (localStorage.getItem("morrow-theme") as "light" | "dark") || "light";
    setTheme(savedTheme);
    document.documentElement.dataset.theme = savedTheme;

    // Online status
    setIsOnline(navigator.onLine);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    // Custom events
    const onNewTask = () => openCreateTask();
    const onViewChange = (e: Event) => {
      const target = (e as CustomEvent<ProjectView>).detail;
      if (["kanban", "list", "calendar"].includes(target)) {
        setViewType(target);
        setActiveTab("Views");
      }
    };
    window.addEventListener("morrow:new-task", onNewTask);
    window.addEventListener("morrow:view", onViewChange);

    // Global keyboard shortcuts
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setShowCommandPalette((prev) => !prev);
      }
      if (
        e.key.toLowerCase() === "n" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement) &&
        !(e.target instanceof HTMLSelectElement)
      ) {
        e.preventDefault();
        openCreateTask();
        setNotice("New task form opened");
        const timer = window.setTimeout(() => setNotice(""), 2500);
      }
      if (e.key === "Escape") {
        setShowCommandPalette(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("morrow:new-task", onNewTask);
      window.removeEventListener("morrow:view", onViewChange);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [dispatch]);

  // Persist storage on updates
  useEffect(() => {
    if (hydratedWorkspace) {
      localStorage.setItem("morrow-workspaces", JSON.stringify({ workspaces, activeWorkspaceId }));
    }
  }, [workspaces, activeWorkspaceId, hydratedWorkspace]);

  useEffect(() => {
    if (hydratedProjects) {
      localStorage.setItem("morrow-projects", JSON.stringify(projects));
    }
  }, [projects, hydratedProjects]);

  useEffect(() => {
    if (hydratedTasks) {
      localStorage.setItem("morrow-tasks", JSON.stringify(tasks));
    }
  }, [tasks, hydratedTasks]);

  useEffect(() => {
    if (hydratedCollaboration) {
      localStorage.setItem("morrow-collaboration", JSON.stringify({ activities, comments }));
    }
  }, [activities, comments, hydratedCollaboration]);

  useEffect(() => {
    localStorage.setItem(
      "morrow-notifications",
      JSON.stringify({ notifications, preferences: notificationPreferences })
    );
  }, [notifications, notificationPreferences]);

  // Full state backup & IndexedDB mirror
  useEffect(() => {
    const payload: ExportPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      user: currentUser,
      activeWorkspaceId,
      workspaces,
      projects,
      tasks,
      activities,
      comments,
      notifications,
      notificationPreferences,
    };
    localStorage.setItem("morrow-app-state", JSON.stringify(payload));
    if (typeof indexedDB !== "undefined") {
      try {
        const request = indexedDB.open("morrow-workspace", 1);
        request.onupgradeneeded = () => {
          if (!request.result.objectStoreNames.contains("state")) {
            request.result.createObjectStore("state");
          }
        };
        request.onsuccess = () => {
          const tx = request.result.transaction("state", "readwrite");
          tx.objectStore("state").put(payload, "app");
        };
      } catch {
        /* IndexedDB fallback */
      }
    }
  }, [
    currentUser,
    activeWorkspaceId,
    workspaces,
    projects,
    tasks,
    activities,
    comments,
    notifications,
    notificationPreferences,
  ]);

  // Toast on new activities
  useEffect(() => {
    if (activities.length > seenActivityCount.current) {
      const latest = activities[0];
      setToastMessage(latest.detail);
      const timer = window.setTimeout(() => setToastMessage(""), 3500);
      seenActivityCount.current = activities.length;
      return () => window.clearTimeout(timer);
    }
    seenActivityCount.current = activities.length;
  }, [activities]);

  // Auto due date alerts simulation (every 15s)
  useEffect(() => {
    const timer = window.setInterval(() => {
      const task = tasks.find((t) => t.dueDate && t.workspaceId === activeWorkspace.id);
      if (task) {
        dispatch(
          addNotification({
            type: "due",
            userId: currentUser.id,
            title: "Due date approaching",
            detail: `${task.title} is coming up.`,
            taskId: task.id,
          })
        );
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, [dispatch, tasks, currentUser.id, activeWorkspace.id]);

  // Mock live activity collaboration simulation (every 12s)
  useEffect(() => {
    const timer = window.setInterval(() => {
      const wsTasks = tasks.filter((t) => t.workspaceId === activeWorkspace.id);
      const liveTask = wsTasks[Math.floor(Math.random() * wsTasks.length)];
      if (liveTask) {
        dispatch(
          addActivity({
            workspaceId: activeWorkspace.id,
            projectId: liveTask.projectId,
            taskId: liveTask.id,
            action: "live update",
            detail: `live update on ${liveTask.title}`,
          })
        );
      }
    }, 12000);
    return () => window.clearInterval(timer);
  }, [dispatch, activeWorkspace.id, tasks]);

  // Sync active workspace defaults
  useEffect(() => {
    setWorkspaceName(activeWorkspace.name);
    setWorkspaceIcon(activeWorkspace.icon);
    setWorkspaceColor(activeWorkspace.color);
    setWorkspaceView(activeWorkspace.defaultView);
  }, [activeWorkspace]);

  // Sync profile defaults
  useEffect(() => {
    setProfileName(currentUser.name);
    setProfileEmail(currentUser.email);
  }, [currentUser]);

  // Workspace items
  const workspaceProjects = projects.filter((p) => p.workspaceId === activeWorkspace.id);
  const activeProjects = workspaceProjects.filter((p) => !p.archived);
  const workspaceTasks = tasks.filter((t) => t.workspaceId === activeWorkspace.id);

  // Default view project
  const currentViewProject =
    activeProjects.find((p) => p.id === viewProjectId) || activeProjects[0] || workspaceProjects[0];

  useEffect(() => {
    if (currentViewProject && !viewProjectId) {
      setViewProjectId(currentViewProject.id);
      setViewType(currentViewProject.lastView || "kanban");
    }
  }, [currentViewProject, viewProjectId]);

  // ==========================================
  // HANDLERS
  // ==========================================

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    localStorage.setItem("morrow-theme", next);
    document.documentElement.dataset.theme = next;
  }

  function notifyUndo() {
    setToastMessage("Task change undone");
    dispatch(undoTasks());
    window.setTimeout(() => setToastMessage(""), 2500);
  }

  function logout() {
    localStorage.removeItem("morrow-session");
    dispatch(signOut());
  }

  function changeUser(next: User) {
    const saved = localUsers().find((p) => p.id === next.id) ?? next;
    localStorage.setItem("morrow-session", saved.id);
    dispatch(signIn(saved));
    setShowProfileModal(false);
  }

  function saveProfile(e: FormEvent) {
    e.preventDefault();
    const updated: User = {
      ...currentUser,
      name: profileName,
      email: profileEmail,
      initials: profileName
        .split(" ")
        .map((p) => p[0])
        .join("")
        .slice(0, 2)
        .toUpperCase(),
    };
    localStorage.setItem(`morrow-user-${currentUser.id}`, JSON.stringify(updated));
    dispatch(updateProfile({ name: profileName, email: profileEmail }));
    setShowProfileModal(false);
  }

  function denyAccess() {
    window.alert("Access denied: viewer access is read-only.");
  }

  // Workspaces
  function handleSelectWorkspace(ws: Workspace) {
    dispatch(switchWorkspace(ws.id));
    setActiveTab(ws.defaultView || "Overview");
    setShowWorkspaceMenu(false);
  }

  function saveWorkspaceSettingsHandler(e: FormEvent) {
    e.preventDefault();
    if (!canManage) return denyAccess();
    dispatch(renameWorkspace({ id: activeWorkspace.id, name: workspaceName.trim() || activeWorkspace.name }));
    dispatch(
      updateWorkspaceSettings({
        id: activeWorkspace.id,
        icon: workspaceIcon || "✦",
        color: workspaceColor,
        defaultView: workspaceView,
      })
    );
    setShowWorkspaceModal(null);
  }

  function createWorkspaceHandler(e: FormEvent) {
    e.preventDefault();
    if (!workspaceName.trim()) return;
    dispatch(
      createWorkspace({
        name: workspaceName.trim(),
        icon: workspaceIcon || "✦",
        color: workspaceColor,
        defaultView: workspaceView,
        memberIds: [currentUser.id],
      })
    );
    setActiveTab(workspaceView);
    setShowWorkspaceModal(null);
  }

  function deleteWorkspaceHandler() {
    if (!canManage) return denyAccess();
    if (workspaces.length <= 1) return;
    requestConfirmation({
      title: "Delete workspace?",
      message: `${activeWorkspace.name} and its projects will be removed from this device.`,
      confirm: () => {
        dispatch(deleteWorkspaceAction(activeWorkspace.id));
        setShowWorkspaceModal(null);
        setShowSettingsModal(false);
      },
    });
  }

  function inviteMemberHandler(e: FormEvent) {
    e.preventDefault();
    if (!canManage) return denyAccess();
    if (inviteId) {
      dispatch(inviteMember({ workspaceId: activeWorkspace.id, userId: inviteId }));
      setInviteId("");
    }
  }

  // Projects
  function openCreateProject() {
    if (!canEdit) return denyAccess();
    setProjectName("");
    setProjectIcon("◈");
    setProjectColor("#ea765f");
    setProjectDescription("");
    setProjectMemberIds([currentUser.id]);
    setProjectTemplate("Blank");
    setShowProjectModal("new");
  }

  function openEditProject(p: Project) {
    if (!canEdit) return denyAccess();
    setProjectName(p.name);
    setProjectIcon(p.icon);
    setProjectColor(p.color);
    setProjectDescription(p.description);
    setProjectMemberIds(p.memberIds);
    setProjectTemplate("Blank");
    setShowProjectModal(p.id);
  }

  function saveProjectHandler(e: FormEvent) {
    e.preventDefault();
    if (!canEdit || !projectName.trim()) return;
    if (showProjectModal === "new") {
      dispatch(
        createProject({
          workspaceId: activeWorkspace.id,
          name: projectName.trim(),
          icon: projectIcon || "◈",
          color: projectColor,
          description: projectDescription,
          memberIds: projectMemberIds,
          taskNames: projectTemplates[projectTemplate],
        })
      );
    } else if (showProjectModal) {
      dispatch(
        updateProject({
          id: showProjectModal,
          name: projectName.trim(),
          icon: projectIcon || "◈",
          color: projectColor,
          description: projectDescription,
          memberIds: projectMemberIds,
        })
      );
    }
    setShowProjectModal(null);
  }

  function deleteProjectHandler(p: Project) {
    if (!canEdit) return denyAccess();
    requestConfirmation({
      title: "Delete project?",
      message: `${p.name} and its tasks will be removed from this device.`,
      confirm: () => dispatch(deleteProjectAction(p.id)),
    });
  }

  function toggleProjectArchive(p: Project) {
    if (!canEdit) return denyAccess();
    dispatch(p.archived ? restoreProject(p.id) : archiveProject(p.id));
  }

  // Tasks
  function openCreateTask(parentId: string | null = null, defaultProjId?: string) {
    if (!canEdit) return denyAccess();
    setTaskTitle("");
    setTaskDescription("");
    setTaskStatus("todo");
    setTaskPriority("medium");
    setTaskDueDate("");
    setTaskAssigneeId(currentUser.id);
    setTaskProjectId(defaultProjId || activeProjects[0]?.id || "");
    setTaskParentId(parentId);
    setTaskLabels("");
    setTaskAttachments([]);
    setShowTaskModal("new");
  }

  function openEditTask(t: Task) {
    if (!canEdit) return denyAccess();
    setTaskTitle(t.title);
    setTaskDescription(t.description);
    setTaskStatus(t.status);
    setTaskPriority(t.priority);
    setTaskDueDate(t.dueDate);
    setTaskAssigneeId(t.assigneeId);
    setTaskProjectId(t.projectId);
    setTaskParentId(t.parentId);
    setTaskLabels(t.labels.join(", "));
    setTaskAttachments(t.attachments || []);
    setShowTaskModal(t.id);
  }

  function saveTaskHandler(e: FormEvent) {
    e.preventDefault();
    if (!canEdit || !taskTitle.trim() || !taskProjectId) return;
    const payload = {
      workspaceId: activeWorkspace.id,
      projectId: taskProjectId,
      parentId: taskParentId,
      title: taskTitle.trim(),
      description: taskDescription,
      status: taskStatus,
      priority: taskPriority,
      dueDate: taskDueDate,
      assigneeId: taskAssigneeId,
      labels: taskLabels
        .split(",")
        .map((l) => l.trim())
        .filter(Boolean),
      attachments: taskAttachments,
    };
    dispatch(snapshotTasks());
    if (showTaskModal === "new") {
      dispatch(createTask(payload));
    } else if (showTaskModal) {
      dispatch(updateTask({ ...payload, id: showTaskModal }));
    }
    setShowTaskModal(null);
    // Optimistic UI update with simulated network delay + rollback on fake failure
    window.setTimeout(() => {
      if (Math.random() < 0.05) {
        dispatch(undoTasks());
        setToastMessage("Simulated network sync failure — changes rolled back");
        window.setTimeout(() => setToastMessage(""), 3500);
      }
    }, 700);
  }

  function attachFilesHandler(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    Promise.all(
      files.map(
        (file) =>
          new Promise<Task["attachments"][number]>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve({ name: file.name, type: file.type, data: String(reader.result) });
            reader.readAsDataURL(file);
          })
      )
    ).then((newFiles) => setTaskAttachments((prev) => [...prev, ...newFiles]));
  }

  function convertTaskHierarchy(t: Task) {
    if (!canEdit) return denyAccess();
    const nextParent = t.parentId ? null : workspaceTasks.find((i) => i.id !== t.id && !i.parentId)?.id ?? null;
    dispatch(updateTask({ ...t, parentId: nextParent }));
  }

  function toggleTaskSelection(id: string) {
    setSelectedTasks((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  }

  function applyBulkAction() {
    if (!canEdit) return denyAccess();
    if (!selectedTasks.length) return;
    dispatch(snapshotTasks());
    dispatch(
      bulkUpdateTasks({
        ids: selectedTasks,
        status: bulkStatus,
        assigneeId: bulkAssignee === "keep" ? undefined : bulkAssignee || null,
      })
    );
    setSelectedTasks([]);
  }

  function applyBulkDelete() {
    if (!canEdit) return denyAccess();
    if (!selectedTasks.length) return;
    requestConfirmation({
      title: "Delete selected tasks?",
      message: `Are you sure you want to delete ${selectedTasks.length} tasks?`,
      confirm: () => {
        dispatch(snapshotTasks());
        dispatch(bulkDeleteTasks(selectedTasks));
        setSelectedTasks([]);
      },
    });
  }

  // Views & Columns
  function handleSelectView(next: ProjectView) {
    setViewType(next);
    if (currentViewProject) {
      dispatch(updateProjectView({ id: currentViewProject.id, lastView: next }));
    }
  }

  function moveTaskToColumn(t: Task, col: string) {
    if (!currentViewProject) return;
    const nextStatus: TaskStatus = col === "done" || col === "in-progress" || col === "todo" ? col : t.status;
    dispatch(updateTask({ ...t, column: col, status: nextStatus }));
  }

  function addColumnHandler() {
    if (currentViewProject && newColumnName.trim() && !currentViewProject.columns.includes(newColumnName.trim())) {
      dispatch(
        updateProjectView({ id: currentViewProject.id, columns: [...currentViewProject.columns, newColumnName.trim()] })
      );
      setNewColumnName("");
    }
  }

  function removeColumnHandler(col: string) {
    if (currentViewProject && currentViewProject.columns.length > 1) {
      dispatch(
        updateProjectView({
          id: currentViewProject.id,
          columns: currentViewProject.columns.filter((c) => c !== col),
        })
      );
    }
  }

  function moveColumnHandler(index: number, direction: -1 | 1) {
    if (!currentViewProject) return;
    const next = [...currentViewProject.columns];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    dispatch(updateProjectView({ id: currentViewProject.id, columns: next }));
  }

  // Presets & Search
  function savePresetHandler() {
    if (!filterPresetName.trim()) return;
    const next = {
      ...filterPresets,
      [filterPresetName.trim()]: {
        query: searchQuery,
        assignee: filterAssignee,
        label: filterLabel,
        priority: filterPriority,
        status: filterStatus,
        from: filterFrom,
        to: filterTo,
        sort: filterSort,
      },
    };
    setFilterPresets(next);
    localStorage.setItem("morrow-filter-presets", JSON.stringify(next));
    setFilterPresetName("");
  }

  function loadPresetHandler(name: string) {
    const p = filterPresets[name];
    if (!p) return;
    setSearchQuery(p.query ?? "");
    setFilterAssignee(p.assignee ?? "");
    setFilterLabel(p.label ?? "");
    setFilterPriority(p.priority ?? "");
    setFilterStatus(p.status ?? "");
    setFilterFrom(p.from ?? "");
    setFilterTo(p.to ?? "");
    setFilterSort(p.sort ?? "dueDate");
  }

  // Comments
  function submitCommentHandler(e: FormEvent) {
    e.preventDefault();
    const targetTask = workspaceTasks.find((t) => t.id === commentTaskId) || workspaceTasks[0];
    if (!targetTask || !commentBody.trim()) return;
    if (editingCommentId) {
      dispatch(updateComment({ id: editingCommentId, body: commentBody.trim() }));
    } else {
      dispatch(addComment({ taskId: targetTask.id, body: commentBody.trim() }));
    }
    setCommentBody("");
    setEditingCommentId(null);
    setMentionOpen(false);
  }

  function selectMentionMember(m: User) {
    setCommentBody((prev) => prev.replace(/@[\w]*$/, `@${m.name} `));
    setMentionOpen(false);
  }

  // Sync & Export
  function downloadExport() {
    const payload: ExportPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      user: currentUser,
      activeWorkspaceId,
      workspaces,
      projects,
      tasks,
      activities,
      comments,
      notifications,
      notificationPreferences,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `morrow-workspace-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setSyncMessage("Workspace data exported.");
  }

  function importFileHandler(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.workspaces)) {
          throw new Error("Invalid");
        }
        const data = parsed as ExportPayload;
        dispatch(hydrateWorkspaces({ workspaces: data.workspaces, activeWorkspaceId: data.activeWorkspaceId }));
        dispatch(hydrateProjects(data.projects));
        dispatch(hydrateTasks(data.tasks));
        dispatch(hydrateActivity({ activities: data.activities, comments: data.comments }));
        dispatch(
          hydrateNotifications({
            notifications: data.notifications,
            preferences: data.notificationPreferences ?? { assignment: true, mention: true, due: true },
          })
        );
        if (data.user) dispatch(signIn(data.user));
        setSyncMessage("Workspace data imported and restored.");
      } catch {
        setSyncMessage("Import failed: invalid Morrow JSON file.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  function syncNowHandler() {
    setIsSyncing(true);
    window.setTimeout(() => {
      setLastSyncTime(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
      setIsSyncing(false);
      setSyncMessage(isOnline ? "Sync complete. Local changes reconciled." : "Offline changes queued for the next sync.");
    }, 800);
  }

  function clearAllDataHandler() {
    requestConfirmation({
      title: "Clear all local data?",
      message: "This removes every workspace, task, project, comment, and preference from this device.",
      confirm: () => {
        [
          "morrow-session",
          "morrow-app-state",
          "morrow-workspaces",
          "morrow-projects",
          "morrow-tasks",
          "morrow-collaboration",
          "morrow-notifications",
          "morrow-filter-presets",
          "morrow-custom-users",
          "morrow-theme",
          "morrow-default-view",
        ].forEach((k) => localStorage.removeItem(k));
        try {
          indexedDB?.deleteDatabase("morrow-workspace");
        } catch {
          /* ignore */
        }
        window.location.reload();
      },
    });
  }

  // ==========================================
  // VIEW HELPERS
  // ==========================================

  function getTaskValue(t: Task, key: string) {
    if (key === "assigneeId") return members.find((m) => m.id === t.assigneeId)?.name ?? "Unassigned";
    if (key === "priority") return t.priority;
    if (key === "status") return t.status;
    if (key === "label") return t.labels[0] ?? "Unlabeled";
    return t.dueDate || "No date";
  }

  const currentProjectTasks = currentViewProject
    ? tasks.filter((t) => t.projectId === currentViewProject.id)
    : [];
  const sortedViewTasks = [...currentProjectTasks].sort((a, b) => {
    const valA = String(getTaskValue(a, String(viewSort)));
    const valB = String(getTaskValue(b, String(viewSort)));
    return valA.localeCompare(valB) * (viewAscending ? 1 : -1);
  });
  const groupedViewTasks =
    viewGroup === "none"
      ? { All: sortedViewTasks }
      : sortedViewTasks.reduce<Record<string, Task[]>>((acc, task) => {
          const key = String(getTaskValue(task, viewGroup));
          (acc[key] ??= []).push(task);
          return acc;
        }, {});

  const septemberDays = Array.from({ length: 30 }, (_, i) => `2025-09-${String(i + 1).padStart(2, "0")}`);

  const filteredSearchTasks = tasks
    .filter((t) => {
      const text = `${t.title} ${t.description} ${t.labels.join(" ")}`.toLowerCase();
      return (
        (!searchQuery || text.includes(searchQuery.toLowerCase())) &&
        (!filterAssignee || t.assigneeId === filterAssignee) &&
        (!filterLabel || t.labels.includes(filterLabel)) &&
        (!filterPriority || t.priority === filterPriority) &&
        (!filterStatus || t.status === filterStatus) &&
        (!filterFrom || t.dueDate >= filterFrom) &&
        (!filterTo || t.dueDate <= filterTo)
      );
    })
    .sort((a, b) => {
      const av =
        filterSort === "title"
          ? a.title
          : filterSort === "priority"
          ? a.priority
          : filterSort === "createdAt"
          ? a.createdAt ?? ""
          : a.dueDate || "9999";
      const bv =
        filterSort === "title"
          ? b.title
          : filterSort === "priority"
          ? b.priority
          : filterSort === "createdAt"
          ? b.createdAt ?? ""
          : b.dueDate || "9999";
      return av.localeCompare(bv);
    });

  const matchingWorkspaces = workspaces.filter(
    (w) => !searchQuery || `${w.name} ${w.defaultView}`.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const matchingProjects = projects.filter(
    (p) => !searchQuery || `${p.name} ${p.description}`.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const unreadCount = notifications.filter((n) => n.userId === currentUser.id && !n.read).length;
  const openTasksCount = workspaceTasks.filter((t) => t.status !== "done").length;
  const completedTasksCount = workspaceTasks.filter((t) => t.status === "done").length;

  const navigationItems = [
    { id: "Overview", label: "Overview", icon: "◈" },
    { id: "My tasks", label: "My tasks", icon: "☑", badge: openTasksCount },
    { id: "Projects", label: "Projects", icon: "▣", badge: activeProjects.length },
    { id: "Calendar", label: "Calendar", icon: "□" },
    { id: "Views", label: "Views & Kanban", icon: "▦" },
    { id: "Collaboration", label: "Activity & Team", icon: "◌" },
  ];

  // ==========================================
  // SIDEBAR RENDER
  // ==========================================

  function renderSidebar() {
    return (
      <aside className="flex h-full w-full lg:w-64 shrink-0 flex-col justify-between border-r border-[#dfe5dc] bg-[#f3f4ed] p-4 text-[#19312f] overflow-y-auto">
        <div>
          {/* Workspace Switcher */}
          <div className="relative mb-5">
            <button
              onClick={() => setShowWorkspaceMenu(!showWorkspaceMenu)}
              className="flex w-full items-center justify-between rounded-2xl border border-[#dfe5dc] bg-white p-2.5 text-left shadow-xs transition hover:border-[#cbd8ce]"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white shadow-xs"
                  style={{ background: activeWorkspace.color }}
                >
                  {activeWorkspace.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-bold leading-tight text-[#19312f]">
                    {activeWorkspace.name}
                  </span>
                  <span className="block text-[10px] text-[#89938e]">{activeWorkspace.memberIds.length} members · {role}</span>
                </div>
              </div>
              <span className="text-xs text-[#89938e]">⌄</span>
            </button>

            {showWorkspaceMenu && (
              <div className="absolute left-0 top-14 z-40 w-64 rounded-2xl border border-[#dfe5dc] bg-white p-2 shadow-xl">
                <p className="px-3 pb-2 pt-1 text-[10px] font-bold uppercase tracking-widest text-[#93a09a]">
                  Switch workspace
                </p>
                <div className="max-h-56 space-y-1 overflow-y-auto">
                  {workspaces.map((ws) => (
                    <button
                      key={ws.id}
                      onClick={() => handleSelectWorkspace(ws)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition hover:bg-[#f0f4ee]"
                    >
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs text-white"
                        style={{ background: ws.color }}
                      >
                        {ws.icon}
                      </span>
                      <span className="min-w-0 flex-1 truncate font-medium text-[#31524b]">
                        {ws.name}
                      </span>
                      {ws.id === activeWorkspace.id && <span className="text-xs font-bold text-[#176b61]">✓</span>}
                    </button>
                  ))}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1 border-t border-[#edf0eb] pt-2">
                  <button
                    onClick={() => {
                      setWorkspaceName(activeWorkspace.name);
                      setWorkspaceIcon(activeWorkspace.icon);
                      setWorkspaceColor(activeWorkspace.color);
                      setWorkspaceView(activeWorkspace.defaultView);
                      setShowWorkspaceModal("settings");
                      setShowWorkspaceMenu(false);
                    }}
                    className="rounded-lg px-2.5 py-1.5 text-center text-xs font-semibold text-[#31524b] hover:bg-[#f0f4ee]"
                  >
                    ⚙ Settings
                  </button>
                  <button
                    onClick={() => {
                      setWorkspaceName("");
                      setWorkspaceIcon("✦");
                      setWorkspaceColor("#19312f");
                      setWorkspaceView("Overview");
                      setShowWorkspaceModal("create");
                      setShowWorkspaceMenu(false);
                    }}
                    className="rounded-lg px-2.5 py-1.5 text-center text-xs font-bold text-[#176b61] hover:bg-[#f0f4ee]"
                  >
                    + New space
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Quick Task & Search */}
          <div className="mb-5 space-y-2">
            <button
              onClick={() => openCreateTask()}
              className="flex w-full items-center justify-between rounded-xl bg-[#176b61] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#12574f]"
            >
              <span className="flex items-center gap-2">
                <span className="text-sm font-bold">+</span>
                <span>New Task</span>
              </span>
              <kbd className="rounded border border-white/25 bg-white/15 px-1.5 py-0.5 text-[10px] font-medium">N</kbd>
            </button>

            <button
              onClick={() => {
                setSearchTab("search");
                setShowSearchModal(true);
              }}
              className="flex w-full items-center justify-between rounded-xl border border-[#dfe5dc] bg-white px-3 py-2 text-xs text-[#647470] shadow-xs transition hover:border-[#cbd8ce]"
            >
              <span className="flex items-center gap-2">
                <span className="text-sm">⌕</span>
                <span>Search</span>
              </span>
              <kbd className="rounded border border-[#dfe5dc] bg-[#f0f4ee] px-1.5 py-0.5 text-[10px] font-medium text-[#89938e]">
                ⌘K
              </kbd>
            </button>
          </div>

          {/* Your Space Navigation */}
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[.22em] text-[#93a09a]">Your space</p>
          <nav className="space-y-1">
            {navigationItems.map((item) => {
              const isCurrent = activeTab === item.id || (item.id === "Calendar" && activeTab === "Views" && viewType === "calendar");
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (item.id === "Calendar") {
                      setViewType("calendar");
                      setActiveTab("Views");
                    } else {
                      setActiveTab(item.id);
                    }
                    setMobileMenuOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition ${
                    isCurrent
                      ? "bg-white font-semibold text-[#176b61] shadow-xs"
                      : "text-[#647470] hover:bg-white/60 hover:text-[#31524b]"
                  }`}
                >
                  <span className="w-4 text-center text-sm">{item.icon}</span>
                  <span className="flex-1">{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isCurrent ? "bg-[#ee725f]/15 text-[#c35448]" : "bg-[#dfe5dc] text-[#647470]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Manage Section */}
          <p className="mb-2 mt-6 px-3 text-[10px] font-bold uppercase tracking-[.22em] text-[#93a09a]">Manage</p>
          <nav className="space-y-1">
            <button
              onClick={() => setShowProfileModal(true)}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#647470] hover:bg-white/60"
            >
              <span className="w-4 text-center">◎</span>
              <span>Profile settings</span>
            </button>

            <button
              onClick={() => {
                setSettingsTab("workspace");
                setShowSettingsModal(true);
              }}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#647470] hover:bg-white/60"
            >
              <span className="w-4 text-center">⚙</span>
              <span>Workspace settings</span>
            </button>

            <button
              onClick={() => setShowHelpCenter(true)}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#647470] hover:bg-white/60"
            >
              <span className="w-4 text-center">❓</span>
              <span>Help center</span>
            </button>

            <button
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#c35448] hover:bg-white/60"
            >
              <span className="w-4 text-center">↪</span>
              <span>Sign out</span>
            </button>
          </nav>

          {/* Signature "A Little Focus" Card */}
          <div className="mt-6 rounded-2xl bg-[#d9e6ce] p-4">
            <p className="text-xs font-bold text-[#31524b]">A little focus</p>
            <p className="mt-1 text-xs leading-5 text-[#52716a]">You have a clear afternoon. Protect it.</p>
            <span className="mt-3 block text-2xl text-[#19312f]">✦</span>
          </div>
        </div>

        {/* Footer Area: Sync & Profile */}
        <div className="border-t border-[#dfe5dc] pt-3 mt-4 space-y-2">
          <button
            onClick={() => setShowDataModal(true)}
            className="flex w-full items-center justify-between rounded-xl border border-[#dfe5dc] bg-white px-3 py-2 text-xs transition hover:border-[#cbd8ce]"
          >
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${isOnline ? "bg-[#4b8f83]" : "bg-[#ee725f]"}`} />
              <span className="font-medium text-[#31524b]">{isOnline ? "Online & Synced" : "Offline"}</span>
            </div>
            <span className="text-[10px] text-[#89938e]">Data ↗</span>
          </button>

          <div className="flex items-center gap-2.5 rounded-xl border border-[#dfe5dc] bg-white p-2 shadow-xs">
            <Avatar user={currentUser} size="normal" />
            <div className="min-w-0 flex-1">
              <span className="block truncate text-xs font-bold leading-tight text-[#19312f]">
                {currentUser.name}
              </span>
              <span className="block truncate text-[10px] text-[#89938e]">Personal space</span>
            </div>
            <button
              onClick={() => setShowProfileModal(true)}
              className="text-xs text-[#89938e] hover:text-[#19312f]"
              title="Profile menu"
            >
              ⌄
            </button>
          </div>
        </div>
      </aside>
    );
  }

  // ==========================================
  // TOP HEADER RENDER
  // ==========================================

  function renderTopHeader() {
    return (
      <header className="flex h-14 sm:h-16 shrink-0 items-center justify-between border-b border-[#dfe5dc] bg-[#fbfaf6] px-3.5 sm:px-8">
        <div className="flex items-center gap-2.5 sm:gap-6">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="rounded-xl border border-[#dfe5dc] bg-white p-2 text-sm text-[#31524b] lg:hidden"
            aria-label="Open menu"
          >
            ☰
          </button>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#ee725f] font-bold text-white shadow-xs">
              m
            </span>
            <span className="hidden font-semibold tracking-wide sm:block text-[#19312f]">morrow</span>
          </div>

          <div className="hidden items-center gap-2 text-xs md:flex">
            <button
              onClick={() => setActiveTab("Overview")}
              className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                activeTab === "Overview" ? "bg-[#e6eee6] text-[#176b61]" : "text-[#73817d] hover:text-[#176b61]"
              }`}
            >
              Workspace
            </button>
            <button
              onClick={() => setShowHelpCenter(true)}
              className="rounded-lg px-3 py-1.5 font-medium text-[#73817d] hover:text-[#176b61]"
            >
              Help center
            </button>
          </div>
        </div>

        {/* Header Right Cluster */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {/* Undo / Redo controls */}
          <div className="hidden sm:flex items-center rounded-xl border border-[#dfe5dc] bg-white p-0.5 shadow-2xs">
            <button
              disabled={!taskHistory.past.length}
              onClick={notifyUndo}
              className="rounded-lg px-2.5 py-1 text-xs font-semibold text-[#31524b] transition hover:bg-[#f0f4ee] disabled:opacity-30"
              title="Undo last task change"
            >
              ↶ Undo
            </button>
            <span className="h-3 w-px bg-[#dfe5dc]" />
            <button
              disabled={!taskHistory.future.length}
              onClick={() => dispatch(redoTasks())}
              className="rounded-lg px-2.5 py-1 text-xs font-semibold text-[#31524b] transition hover:bg-[#f0f4ee] disabled:opacity-30"
              title="Redo task change"
            >
              ↷ Redo
            </button>
          </div>

          {/* Search Trigger with role indicator */}
          <button
            onClick={() => {
              setSearchTab("search");
              setShowSearchModal(true);
            }}
            className="flex items-center gap-1.5 rounded-xl border border-[#dfe5dc] bg-white px-2.5 sm:px-3 py-1.5 text-xs font-bold text-[#31524b] shadow-2xs transition hover:border-[#cbd8ce]"
          >
            <span>⌕</span>
            <span className="hidden xs:inline">Search</span>
            <span className="hidden sm:inline text-[#89938e]">·</span>
            <span className="hidden sm:inline capitalize text-[#176b61]">{role}</span>
          </button>

          {/* Notifications button */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl border border-[#dfe5dc] bg-white text-sm text-[#31524b] shadow-2xs transition hover:bg-[#f0f4ee]"
              title="Notifications"
            >
              ♢
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ee725f] px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 top-12 z-50 w-[calc(100vw-28px)] max-w-xs sm:w-80 rounded-2xl border border-[#dfe5dc] bg-[#fbfaf6] p-4 shadow-2xl">
                <div className="flex items-center justify-between border-b border-[#edf0eb] pb-3">
                  <h3 className="serif text-xl font-bold text-[#19312f]">Notifications</h3>
                  <button
                    onClick={() => dispatch(markAllNotificationsRead())}
                    className="text-xs font-bold text-[#176b61] hover:underline"
                  >
                    Mark all read
                  </button>
                </div>

                <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
                  {notifications
                    .filter((n) => n.userId === currentUser.id)
                    .slice(0, 8)
                    .map((n) => (
                      <button
                        key={n.id}
                        onClick={() => dispatch(markNotificationRead(n.id))}
                        className={`w-full rounded-xl border p-3 text-left transition ${
                          n.read ? "border-[#edf0eb] bg-white" : "border-[#f1c1a9] bg-[#fff7f2]"
                        }`}
                      >
                        <p className="text-xs font-bold text-[#31524b]">{n.title}</p>
                        <p className="mt-1 text-[11px] leading-4 text-[#647470]">{n.detail}</p>
                        <span className="mt-1.5 block text-[9px] font-medium uppercase tracking-wider text-[#89938e]">
                          {n.type} · {new Date(n.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                        </span>
                      </button>
                    ))}
                  {!notifications.filter((n) => n.userId === currentUser.id).length && (
                    <p className="py-8 text-center text-xs text-[#89938e]">No notifications.</p>
                  )}
                </div>

                <div className="mt-3 border-t border-[#edf0eb] pt-3">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#93a09a]">Preferences</p>
                  <div className="mt-2 space-y-1.5">
                    {(["assignment", "mention", "due"] as NotificationType[]).map((type) => (
                      <label key={type} className="flex items-center justify-between text-xs text-[#647470]">
                        <span className="capitalize">{type} alerts</span>
                        <input
                          type="checkbox"
                          checked={notificationPreferences[type]}
                          onChange={(e) => dispatch(setNotificationPreference({ type, enabled: e.target.checked }))}
                          className="h-3.5 w-3.5 accent-[#176b61]"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Theme Switcher */}
          <button
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#dfe5dc] bg-white text-sm text-[#31524b] shadow-2xs transition hover:bg-[#f0f4ee]"
            title={`Toggle ${theme === "light" ? "dark" : "light"} theme`}
          >
            {theme === "light" ? "☾" : "☀"}
          </button>

          {/* Settings */}
          <button
            onClick={() => {
              setSettingsTab("app");
              setShowSettingsModal(true);
            }}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#dfe5dc] bg-white text-sm text-[#31524b] shadow-2xs transition hover:bg-[#f0f4ee]"
            title="Settings"
          >
            ⚙
          </button>
        </div>
      </header>
    );
  }

  // ==========================================
  // VIEW: OVERVIEW
  // ==========================================

  function renderOverviewView() {
    const todayTasks = workspaceTasks.filter((t) => t.status !== "done").slice(0, 5);

    return (
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Welcome Greeting with Edit Profile ↗ */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#86938e]">
              {new Date().toLocaleDateString(undefined, {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </p>
            <h1 className="serif mt-1.5 text-4xl sm:text-5xl font-normal text-[#19312f]">
              Good morning, {currentUser.name.split(" ")[0]}.
            </h1>
            <p className="mt-2 text-sm text-[#6d7c77]">Here’s a gentle look at what’s waiting for you.</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowProfileModal(true)}
              className="rounded-xl border border-[#cbd8ce] bg-white px-4 py-2.5 text-xs font-semibold text-[#31524b] shadow-xs hover:border-[#176b61]"
            >
              Edit profile <span className="ml-1">↗</span>
            </button>
            <button
              onClick={() => openCreateTask()}
              className="rounded-xl bg-[#176b61] px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#12574f]"
            >
              + New task
            </button>
          </div>
        </div>

        {/* Focus & Rhythm Grid */}
        <div className="grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
          <div className="rounded-3xl bg-[#19312f] p-7 text-[#f7f5ef] shadow-md sm:p-8">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.2em] text-[#b8d0b8]">This week</p>
                <h2 className="serif mt-3 text-3xl">Your rhythm is steady.</h2>
              </div>
              <span className="text-3xl text-[#ee725f]">✦</span>
            </div>

            <div className="mt-10 flex items-end gap-5">
              <strong className="text-5xl font-medium sm:text-6xl">
                {Math.min(100, Math.round(((completedTasksCount + 1) / (workspaceTasks.length || 1)) * 100))}%
              </strong>
              <span className="mb-2 text-xs leading-5 text-[#c1d0c5]">
                of your weekly focus
                <br />time is accounted for
              </span>
            </div>

            <div className="mt-6 h-2 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-[#ee725f] transition-all duration-500"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round(((completedTasksCount + 1) / (workspaceTasks.length || 1)) * 100)
                  )}%`,
                }}
              />
            </div>

            <div className="mt-3 flex justify-between text-xs text-[#afc1b7]">
              <span>4h 26m focused</span>
              <span>6h goal</span>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-3xl border border-[#dfe5dc] bg-white p-7 shadow-xs sm:p-8">
            <div>
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-[.2em] text-[#93a09a]">Today</p>
                <span className="rounded-full bg-[#fff0e9] px-3 py-1 text-xs font-bold text-[#c35448]">
                  {openTasksCount} open
                </span>
              </div>

              <div className="mt-5 space-y-3">
                {todayTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-start gap-3 rounded-xl p-2 transition hover:bg-[#f0f4ee]"
                  >
                    <button
                      onClick={() => (canEdit ? dispatch(toggleTaskStatus(task.id)) : denyAccess())}
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[10px] transition ${
                        task.status === "done"
                          ? "border-[#176b61] bg-[#176b61] text-white"
                          : "border-[#b7c7bc] text-transparent hover:border-[#176b61]"
                      }`}
                    >
                      ✓
                    </button>
                    <button
                      onClick={() => openEditTask(task)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <span
                        className={`block truncate text-xs font-semibold ${
                          task.status === "done" ? "text-[#9aa49f] line-through" : "text-[#31524b]"
                        }`}
                      >
                        {task.title}
                      </span>
                      <span className="block text-[10px] text-[#a1aaa5]">
                        {workspaceProjects.find((p) => p.id === task.projectId)?.name || "Task"} ·{" "}
                        {task.dueDate || "Today"}
                      </span>
                    </button>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                        task.priority === "high"
                          ? "bg-[#fff0e9] text-[#c35448]"
                          : "bg-[#f0f4ee] text-[#71857b]"
                      }`}
                    >
                      {task.priority}
                    </span>
                  </div>
                ))}

                {!todayTasks.length && (
                  <p className="py-6 text-center text-xs text-[#89938e]">
                    Everything is done for today. Enjoy your focus!
                  </p>
                )}
              </div>
            </div>

            <button
              onClick={() => setActiveTab("My tasks")}
              className="mt-6 flex items-center gap-1 text-xs font-bold text-[#176b61] hover:underline"
            >
              <span>View all tasks</span>
              <span>→</span>
            </button>
          </div>
        </div>

        {/* Projects Section */}
        <div>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="serif text-3xl font-medium text-[#19312f]">Your projects</h2>
              <p className="mt-1 text-xs text-[#7b8984]">A pulse check on the things in motion.</p>
            </div>
            <button
              onClick={openCreateProject}
              className="rounded-xl bg-[#176b61] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#12574f]"
            >
              + New project
            </button>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {activeProjects.map((project) => {
              const projTasks = tasks.filter((t) => t.projectId === project.id);
              const doneCount = projTasks.filter((t) => t.status === "done").length;
              const progress = projTasks.length ? Math.round((doneCount / projTasks.length) * 100) : 0;

              return (
                <div
                  key={project.id}
                  onClick={() => {
                    setViewProjectId(project.id);
                    setActiveTab("Views");
                  }}
                  className="group cursor-pointer rounded-2xl border border-[#dfe5dc] bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <div className="mb-6 flex items-center justify-between">
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-sm text-white shadow-xs"
                      style={{ background: project.color }}
                    >
                      {project.icon}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditProject(project);
                      }}
                      className="text-lg leading-none text-[#aab4af] hover:text-[#31524b]"
                    >
                      ···
                    </button>
                  </div>

                  <h3 className="font-bold text-[#31524b] group-hover:text-[#176b61] transition">
                    {project.name}
                  </h3>
                  <p className="mt-1 line-clamp-1 text-xs text-[#98a39e]">
                    {project.description || `${projTasks.length} tasks in progress`}
                  </p>

                  <div className="mt-6 flex items-center gap-3">
                    <div className="h-1.5 flex-1 rounded-full bg-[#e9eee8] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${progress}%`, background: project.color }}
                      />
                    </div>
                    <span className="text-xs font-bold text-[#788681]">{progress}%</span>
                  </div>
                </div>
              );
            })}

            {!activeProjects.length && (
              <div className="col-span-full rounded-2xl border border-dashed border-[#dfe5dc] p-10 text-center">
                <p className="text-sm font-semibold text-[#31524b]">No active projects</p>
                <button
                  onClick={openCreateProject}
                  className="mt-3 rounded-xl bg-[#176b61] px-4 py-2 text-xs font-bold text-white shadow-xs"
                >
                  Create project
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW: MY TASKS
  // ==========================================

  function renderTasksView() {
    const rootTasks = workspaceTasks.filter((t) => !t.parentId);
    const filteredRoots = rootTasks.filter((t) => {
      if (taskFilterStatus === "todo") return t.status === "todo";
      if (taskFilterStatus === "in-progress") return t.status === "in-progress";
      if (taskFilterStatus === "done") return t.status === "done";
      return true;
    });

    function renderTaskItem(task: Task, depth = 0): React.ReactNode {
      const children = workspaceTasks.filter((item) => item.parentId === task.id);
      const assignee = members.find((m) => m.id === task.assigneeId);
      const isSelected = selectedTasks.includes(task.id);
      const isDone = task.status === "done";

      return (
        <div key={task.id} className="group">
          <div
            className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 transition ${
              isSelected ? "bg-[#e7ede5]" : "hover:bg-[#f0f4ee]"
            }`}
            style={{ marginLeft: `${depth * 20}px` }}
          >
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => toggleTaskSelection(task.id)}
              className="h-4 w-4 accent-[#176b61] rounded cursor-pointer"
            />

            <button
              onClick={() => (canEdit ? dispatch(toggleTaskStatus(task.id)) : denyAccess())}
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs transition ${
                isDone
                  ? "border-[#176b61] bg-[#176b61] text-white"
                  : "border-[#b7c7bc] text-transparent hover:border-[#176b61]"
              }`}
              title={isDone ? "Mark as pending" : "Mark as done"}
            >
              ✓
            </button>

            <button
              onClick={() => openEditTask(task)}
              className={`min-w-0 flex-1 truncate text-left text-sm ${
                isDone ? "text-[#9aa49f] line-through" : "font-medium text-[#31524b]"
              }`}
            >
              {task.title}
            </button>

            {task.labels && task.labels.length > 0 && (
              <div className="hidden md:flex gap-1">
                {task.labels.slice(0, 2).map((l) => (
                  <span
                    key={l}
                    className="rounded-md bg-[#e7ede5] px-2 py-0.5 text-[10px] font-semibold text-[#31524b]"
                  >
                    #{l}
                  </span>
                ))}
              </div>
            )}

            {task.attachments && task.attachments.length > 0 && (
              <span className="text-xs text-[#89938e]" title={`${task.attachments.length} attachment(s)`}>
                📎 {task.attachments.length}
              </span>
            )}

            <span
              className={`hidden sm:inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                task.priority === "high"
                  ? "bg-[#fff0e9] text-[#c35448]"
                  : "bg-[#f0f4ee] text-[#71857b]"
              }`}
            >
              {task.priority}
            </span>

            {assignee && <Avatar user={assignee} size="small" />}

            <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition">
              <button
                onClick={() => openCreateTask(task.id, task.projectId)}
                title="Add subtask"
                className="rounded p-1 text-xs text-[#89938e] hover:text-[#176b61]"
              >
                +
              </button>
              <button
                onClick={() => (canEdit ? dispatch(duplicateTask(task.id)) : denyAccess())}
                title="Duplicate task"
                className="rounded p-1 text-xs text-[#89938e] hover:text-[#176b61]"
              >
                ⧉
              </button>
              <button
                onClick={() => (canEdit ? dispatch(deleteTask(task.id)) : denyAccess())}
                title="Delete task"
                className="rounded p-1 text-xs text-[#c35448]"
              >
                ×
              </button>
            </div>
          </div>

          {children.map((child) => renderTaskItem(child, depth + 1))}
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="serif text-3xl font-medium text-[#19312f]">Tasks</h1>
            <p className="mt-1 text-xs text-[#6d7c77]">
              {workspaceTasks.length} tasks · {openTasksCount} open
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex rounded-xl bg-[#f0f4ee] p-1">
              {[
                { id: "all", label: "All" },
                { id: "todo", label: "To do" },
                { id: "in-progress", label: "In progress" },
                { id: "done", label: "Done" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setTaskFilterStatus(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    taskFilterStatus === tab.id ? "bg-white text-[#176b61] shadow-2xs" : "text-[#89938e]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => openCreateTask()}
              className="rounded-xl bg-[#176b61] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#12574f]"
            >
              + New task
            </button>
          </div>
        </div>

        {selectedTasks.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#e7ede5] p-3 text-[#31524b]">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold">{selectedTasks.length} selected</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={bulkStatus}
                onChange={(e) => setBulkStatus(e.target.value as TaskStatus)}
                className="rounded-lg border-0 bg-white px-2.5 py-1 text-xs"
              >
                <option value="todo">To do</option>
                <option value="in-progress">In progress</option>
                <option value="done">Done</option>
              </select>

              <select
                value={bulkAssignee}
                onChange={(e) => setBulkAssignee(e.target.value)}
                className="rounded-lg border-0 bg-white px-2.5 py-1 text-xs"
              >
                <option value="keep">Keep assignee</option>
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>

              <button
                onClick={applyBulkAction}
                className="rounded-lg bg-[#176b61] px-3 py-1 text-xs font-bold text-white"
              >
                Apply
              </button>

              <button
                onClick={applyBulkDelete}
                className="rounded-lg bg-[#fff0e9] px-3 py-1 text-xs font-bold text-[#c35448]"
              >
                Delete
              </button>

              <button
                onClick={() => setSelectedTasks([])}
                className="px-2 py-1 text-xs text-[#89938e] hover:text-[#31524b]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-[#dfe5dc] bg-white p-4 shadow-xs">
          <div className="space-y-1">
            {filteredRoots.map((task) => renderTaskItem(task))}
          </div>

          {!filteredRoots.length && (
            <div className="py-12 text-center text-xs text-[#89938e]">
              No tasks yet. Start with a clear next step.
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW: PROJECTS
  // ==========================================

  function renderProjectsView() {
    const displayedProjects = workspaceProjects.filter((p) => p.archived === projectArchivedTab);

    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="serif text-3xl font-medium text-[#19312f]">Projects</h1>
            <p className="mt-1 text-xs text-[#6d7c77]">Project space for {activeWorkspace.name}</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex rounded-xl bg-[#f0f4ee] p-1">
              <button
                onClick={() => setProjectArchivedTab(false)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  !projectArchivedTab ? "bg-white text-[#176b61] shadow-2xs" : "text-[#89938e]"
                }`}
              >
                Active
              </button>
              <button
                onClick={() => setProjectArchivedTab(true)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  projectArchivedTab ? "bg-white text-[#176b61] shadow-2xs" : "text-[#89938e]"
                }`}
              >
                Archived
              </button>
            </div>

            <button
              onClick={openCreateProject}
              className="rounded-xl bg-[#176b61] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#12574f]"
            >
              + New project
            </button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {displayedProjects.map((p) => {
            const projTasks = tasks.filter((t) => t.projectId === p.id);

            return (
              <div
                key={p.id}
                className="flex flex-col justify-between rounded-2xl border border-[#edf0eb] bg-white p-5 shadow-xs transition hover:shadow-md"
              >
                <div>
                  <div className="flex items-start gap-3">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                      style={{ background: p.color }}
                    >
                      {p.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[#31524b]">{p.name}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-[#89938e]">
                        {p.description || "No description yet."}
                      </p>
                      <p className="mt-2 text-[10px] text-[#a1aaa5]">
                        {p.taskNames.length} starter tasks · {p.memberIds.length} members
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#edf0eb] pt-3">
                  <button
                    onClick={() => {
                      setViewProjectId(p.id);
                      setActiveTab("Views");
                    }}
                    className="text-xs font-bold text-[#176b61] hover:underline"
                  >
                    Open view →
                  </button>

                  <div className="flex gap-3 text-xs font-semibold">
                    <button onClick={() => openEditProject(p)} className="text-[#176b61]">
                      Edit
                    </button>
                    <button onClick={() => toggleProjectArchive(p)} className="text-[#a86b2b]">
                      {p.archived ? "Restore" : "Archive"}
                    </button>
                    <button onClick={() => deleteProjectHandler(p)} className="text-[#c35448]">
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {!displayedProjects.length && (
            <div className="col-span-full rounded-2xl border border-dashed border-[#dfe5dc] p-12 text-center text-sm text-[#89938e]">
              {projectArchivedTab ? "No archived projects." : "Create your first project."}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW: VIEWS & CALENDAR
  // ==========================================

  function renderViewsView() {
    if (!currentViewProject) {
      return (
        <div className="mx-auto max-w-lg rounded-3xl border border-[#dfe5dc] bg-white p-12 text-center shadow-xs">
          <p className="text-sm text-[#89938e]">Create a project to use views.</p>
          <button
            onClick={openCreateProject}
            className="mt-4 rounded-xl bg-[#176b61] px-4 py-2 text-xs font-bold text-white shadow-xs"
          >
            Create project
          </button>
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Project Selector & Views Bar */}
        <div className="flex flex-wrap items-center gap-3 border-b border-[#edf0eb] pb-4 bg-white p-4 rounded-2xl border border-[#dfe5dc] shadow-xs">
          <select
            value={currentViewProject.id}
            onChange={(e) => {
              setViewProjectId(e.target.value);
              const next = activeProjects.find((p) => p.id === e.target.value);
              if (next) setViewType(next.lastView || "kanban");
            }}
            className="rounded-xl border border-[#d6ddd6] bg-white px-3 py-2 text-sm font-semibold text-[#31524b]"
          >
            {activeProjects.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>

          <div className="flex rounded-xl bg-[#f0f4ee] p-1">
            {(["kanban", "list", "calendar"] as ProjectView[]).map((item) => (
              <button
                key={item}
                onClick={() => handleSelectView(item)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition ${
                  viewType === item ? "bg-white text-[#176b61] shadow-2xs" : "text-[#89938e]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          {viewType === "list" && (
            <>
              <select
                value={viewGroup}
                onChange={(e) => setViewGroup(e.target.value)}
                className="rounded-xl border border-[#d6ddd6] px-3 py-1.5 text-xs"
              >
                <option value="none">No grouping</option>
                <option value="assigneeId">Group by assignee</option>
                <option value="status">Group by status</option>
                <option value="priority">Group by priority</option>
                <option value="label">Group by label</option>
              </select>

              <select
                value={String(viewSort)}
                onChange={(e) => setViewSort(e.target.value as keyof Task)}
                className="rounded-xl border border-[#d6ddd6] px-3 py-1.5 text-xs"
              >
                <option value="dueDate">Sort by due date</option>
                <option value="title">Sort by title</option>
                <option value="priority">Sort by priority</option>
                <option value="status">Sort by status</option>
              </select>

              <button
                onClick={() => setViewAscending(!viewAscending)}
                className="rounded-xl border border-[#d6ddd6] px-3 py-1.5 text-xs"
              >
                {viewAscending ? "↑ Asc" : "↓ Desc"}
              </button>
            </>
          )}

          <button
            onClick={() => openCreateTask(null, currentViewProject.id)}
            className="ml-auto rounded-xl bg-[#176b61] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#12574f]"
          >
            + Add card
          </button>
        </div>

        {/* KANBAN BOARD */}
        {viewType === "kanban" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={newColumnName}
                onChange={(e) => setNewColumnName(e.target.value)}
                placeholder="New column name"
                className="w-full sm:w-auto flex-1 rounded-xl border border-[#d6ddd6] bg-white px-3 py-2 text-xs outline-none focus:border-[#176b61]"
              />
              <button
                onClick={addColumnHandler}
                className="rounded-xl bg-[#e7ede5] px-3 py-2 text-xs font-bold text-[#31524b] hover:bg-[#d9e6ce]"
              >
                + Add column
              </button>
              <span className="hidden sm:inline-block ml-auto text-xs text-[#89938e]">Drag cards between columns</span>
            </div>

            <div className="flex gap-3 overflow-x-auto pb-4 snap-x snap-mandatory">
              {currentViewProject.columns.map((column, index) => {
                const colTasks = currentProjectTasks.filter(
                  (t) => (t.column || t.status) === column
                );

                return (
                  <div
                    key={column}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      const t = tasks.find((item) => item.id === draggedTaskId);
                      if (t) moveTaskToColumn(t, column);
                      setDraggedTaskId(null);
                    }}
                    className="min-h-56 w-[82vw] max-w-xs sm:w-72 shrink-0 snap-start rounded-2xl bg-[#f0f4ee] p-3.5 shadow-xs"
                  >
                    <div className="mb-3 flex items-center gap-1">
                      <h4 className="flex-1 text-xs font-bold uppercase tracking-widest text-[#647470]">
                        {column} ({colTasks.length})
                      </h4>
                      <button
                        onClick={() => moveColumnHandler(index, -1)}
                        className="text-xs text-[#89938e] hover:text-[#31524b]"
                        title="Move left"
                      >
                        ←
                      </button>
                      <button
                        onClick={() => moveColumnHandler(index, 1)}
                        className="text-xs text-[#89938e] hover:text-[#31524b]"
                        title="Move right"
                      >
                        →
                      </button>
                      {currentViewProject.columns.length > 1 && (
                        <button
                          onClick={() => removeColumnHandler(column)}
                          className="text-xs text-[#c35448]"
                          title="Remove column"
                        >
                          ×
                        </button>
                      )}
                    </div>

                    <div className="space-y-2">
                      {colTasks.map((task) => (
                        <div
                          key={task.id}
                          draggable
                          onDragStart={() => setDraggedTaskId(task.id)}
                          onClick={() => openEditTask(task)}
                          className="cursor-grab rounded-xl border border-[#dfe5dc] bg-white p-3 shadow-2xs active:cursor-grabbing hover:border-[#cbd8ce]"
                        >
                          <p className="text-sm font-semibold text-[#31524b]">{task.title}</p>
                          <div className="mt-2 flex items-center justify-between text-[10px] text-[#89938e]">
                            <span>
                              {task.priority} · {getTaskValue(task, "assigneeId")}
                            </span>
                            <span className="font-semibold text-[#176b61] sm:hidden">Edit →</span>
                          </div>
                        </div>
                      ))}

                      {!colTasks.length && (
                        <div className="flex h-24 items-center justify-center rounded-xl border border-dashed border-[#dfe5dc] text-xs text-[#a1aaa5]">
                          Drop cards here
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* LIST VIEW */}
        {viewType === "list" && (
          <div className="max-h-[60vh] overflow-x-auto space-y-4">
            {Object.entries(groupedViewTasks).map(([heading, items]) => (
              <div key={heading} className="mb-4 min-w-[480px]">
                <h4 className="mb-2 text-xs font-bold uppercase tracking-widest text-[#93a09a]">
                  {heading} ({items.length})
                </h4>
                <div className="overflow-hidden rounded-xl border border-[#dfe5dc] bg-white shadow-xs">
                  <div className="grid grid-cols-[1.7fr_1fr_.8fr_.8fr] bg-[#f0f4ee] px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-[#89938e]">
                    <span>Task</span>
                    <span>Assignee</span>
                    <span>Priority</span>
                    <span>Due</span>
                  </div>
                  {items.map((task) => (
                    <div
                      key={task.id}
                      onClick={() => openEditTask(task)}
                      className="grid grid-cols-[1.7fr_1fr_.8fr_.8fr] border-t border-[#edf0eb] px-3 py-3 text-xs text-[#31524b] hover:bg-[#fbfaf6] cursor-pointer"
                    >
                      <span className={task.status === "done" ? "line-through opacity-50" : "font-semibold"}>
                        {task.title}
                      </span>
                      <span>{getTaskValue(task, "assigneeId")}</span>
                      <span>{task.priority}</span>
                      <span>{task.dueDate || "—"}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* CALENDAR VIEW */}
        {viewType === "calendar" && (
          <div className="rounded-2xl border border-[#dfe5dc] bg-white p-4 sm:p-5 shadow-xs overflow-x-auto">
            <div className="min-w-[500px]">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="serif text-2xl font-bold text-[#19312f]">September 2025</h3>
                <span className="text-xs text-[#89938e]">Tasks grouped by due date</span>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase tracking-widest text-[#89938e]">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                  <span key={day} className="py-1">
                    {day}
                  </span>
                ))}
                {septemberDays.map((date) => {
                  const dayNumber = Number(date.slice(-2));
                  const dayTasks = currentProjectTasks.filter((t) => t.dueDate === date);

                  return (
                    <div
                      key={date}
                      className="min-h-20 rounded-xl border border-[#edf0eb] bg-[#fbfaf6] p-2 text-left transition hover:border-[#cbd8ce]"
                    >
                      <span className="text-xs font-bold text-[#647470]">{dayNumber}</span>
                      <div className="mt-1 space-y-1">
                        {dayTasks.map((task) => (
                          <div
                            key={task.id}
                            onClick={() => openEditTask(task)}
                            className="cursor-pointer truncate rounded-lg px-2 py-1 text-[10px] font-semibold text-white shadow-2xs"
                            style={{
                              background: task.status === "done" ? "#6a9d92" : currentViewProject.color,
                            }}
                            title={task.title}
                          >
                            {task.title}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // VIEW: COLLABORATION
  // ==========================================

  function renderCollaborationView() {
    const feed = activities.filter(
      (a) =>
        a.workspaceId === activeWorkspace.id &&
        (!collabProjectId || a.projectId === collabProjectId) &&
        (!collabUserFilter || a.actorId === collabUserFilter) &&
        (!collabActionFilter || a.action === collabActionFilter)
    );

    const activeTaskForComments =
      workspaceTasks.find((t) => t.id === commentTaskId) || workspaceTasks[0];
    const taskComments = comments.filter((c) => c.taskId === activeTaskForComments?.id);
    const mentionQuery = commentBody.match(/@([\w]*)$/)?.[1]?.toLowerCase() ?? "";
    const mentionMatches = mentionOpen ? members.filter((m) => m.name.toLowerCase().includes(mentionQuery)) : [];

    function formatTime(val: string) {
      return new Date(val).toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });
    }

    function actorName(id: string) {
      return members.find((m) => m.id === id)?.name ?? mockUsers.find((m) => m.id === id)?.name ?? "A teammate";
    }

    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="serif text-3xl font-medium text-[#19312f]">Activity & Team</h1>
            <p className="mt-1 text-xs text-[#6d7c77]">Team activity feed and task discussions</p>
          </div>

          <div className="flex rounded-xl bg-[#f0f4ee] p-1">
            <button
              onClick={() => setCollabTab("activity")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                collabTab === "activity" ? "bg-white text-[#176b61] shadow-2xs" : "text-[#89938e]"
              }`}
            >
              Activity feed
            </button>
            <button
              onClick={() => setCollabTab("comments")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                collabTab === "comments" ? "bg-white text-[#176b61] shadow-2xs" : "text-[#89938e]"
              }`}
            >
              Comments
            </button>
          </div>
        </div>

        {collabTab === "activity" ? (
          <div className="rounded-2xl border border-[#dfe5dc] bg-white p-4 sm:p-6 shadow-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={collabProjectId}
                onChange={(e) => setCollabProjectId(e.target.value)}
                className="rounded-lg border border-[#d6ddd6] px-2 py-2 text-xs"
              >
                <option value="">All projects</option>
                {workspaceProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>

              <select
                value={collabUserFilter}
                onChange={(e) => setCollabUserFilter(e.target.value)}
                className="rounded-lg border border-[#d6ddd6] px-2 py-2 text-xs"
              >
                <option value="">All users</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>

              <select
                value={collabActionFilter}
                onChange={(e) => setCollabActionFilter(e.target.value as ActivityAction | "")}
                className="rounded-lg border border-[#d6ddd6] px-2 py-2 text-xs"
              >
                <option value="">All actions</option>
                <option value="created">Created</option>
                <option value="edited">Edited</option>
                <option value="status changed">Status</option>
                <option value="commented">Commented</option>
                <option value="live update">Live</option>
              </select>
            </div>

            <div className="mt-5 max-h-80 space-y-2 overflow-y-auto pr-1">
              {feed.map((entry) => (
                <div key={entry.id} className="rounded-xl border border-[#edf0eb] bg-[#fbfaf6] p-3.5">
                  <p className="text-xs text-[#31524b]">
                    <strong>{actorName(entry.actorId)}</strong> {entry.detail}
                  </p>
                  <p className="mt-1 text-[10px] text-[#89938e]">
                    {entry.action} · {formatTime(entry.createdAt)}
                  </p>
                </div>
              ))}

              {!feed.length && (
                <p className="py-8 text-center text-sm text-[#89938e]">No activity matches these filters.</p>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#dfe5dc] bg-white p-6 shadow-xs">
            <select
              value={activeTaskForComments?.id ?? ""}
              onChange={(e) => setCommentTaskId(e.target.value)}
              className="w-full rounded-lg border border-[#d6ddd6] px-3 py-2 text-sm"
            >
              {workspaceTasks.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>

            <div className="mt-5 max-h-64 space-y-3 overflow-y-auto pr-1">
              {taskComments.map((comment) => (
                <div key={comment.id} className="rounded-xl border border-[#edf0eb] bg-[#fbfaf6] p-3.5">
                  <div className="flex items-start gap-2.5">
                    <Avatar user={members.find((m) => m.id === comment.authorId) ?? mockUsers[0]} size="small" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#31524b]">{actorName(comment.authorId)}</p>
                      <p className="mt-1 whitespace-pre-wrap text-xs text-[#647470]">{comment.body}</p>
                      <p className="mt-2 text-[10px] text-[#89938e]">
                        {formatTime(comment.updatedAt ?? comment.createdAt)}
                        {comment.updatedAt ? " · edited" : ""}
                      </p>
                    </div>
                    {comment.authorId === currentUser.id && (
                      <div className="flex gap-2 text-[10px]">
                        <button
                          onClick={() => {
                            setEditingCommentId(comment.id);
                            setCommentBody(comment.body);
                          }}
                          className="font-bold text-[#176b61] hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => dispatch(deleteComment(comment.id))}
                          className="font-bold text-[#c35448] hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {!taskComments.length && (
                <p className="py-6 text-center text-sm text-[#89938e]">Start the conversation on this task.</p>
              )}
            </div>

            <form onSubmit={submitCommentHandler} className="relative mt-4">
              <textarea
                value={commentBody}
                onChange={(e) => {
                  setCommentBody(e.target.value);
                  setMentionOpen(e.target.value.includes("@"));
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setMentionOpen(false);
                }}
                rows={3}
                placeholder="Write a comment... use @ to mention"
                className="w-full resize-none rounded-xl border border-[#d6ddd6] bg-white px-3.5 py-3 text-xs outline-none focus:border-[#176b61]"
              />

              {mentionOpen && mentionMatches.length > 0 && (
                <div className="absolute bottom-16 left-2 z-10 w-48 rounded-xl border border-[#dfe5dc] bg-white p-1 shadow-lg">
                  {mentionMatches.map((member) => (
                    <button
                      type="button"
                      key={member.id}
                      onClick={() => selectMentionMember(member)}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-xs hover:bg-[#f0f4ee]"
                    >
                      <Avatar user={member} size="small" />
                      {member.name}
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-2 flex items-center justify-between">
                <span className="text-[10px] text-[#89938e]">Mock live collaboration enabled</span>
                <button className="rounded-xl bg-[#176b61] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#12574f]">
                  {editingCommentId ? "Save edit" : "Comment"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // VIEW: CALENDAR DEDICATED
  // ==========================================

  function renderCalendarTab() {
    return renderViewsView();
  }

  // ==========================================
  // ALL POPUPS & MODALS
  // ==========================================

  return (
    <div className="flex h-screen overflow-hidden bg-[#f7f5ef] text-[#19312f]">
      {/* Sidebar Desktop */}
      <div className="hidden lg:block h-full">{renderSidebar()}</div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-[#19312f]/45 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="relative flex h-full w-72 max-w-[85vw] flex-col bg-[#f3f4ed] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#dfe5dc] px-4 py-3 bg-[#f3f4ed]">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#ee725f] text-xs font-bold text-white shadow-2xs">
                  m
                </span>
                <span className="font-semibold text-sm tracking-wide text-[#19312f]">morrow</span>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#dfe5dc] bg-white text-sm font-bold text-[#31524b] hover:bg-[#e7ede5]"
                aria-label="Close menu"
              >
                ×
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {renderSidebar()}
            </div>
          </div>
        </div>
      )}

      {/* Main Viewport */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {renderTopHeader()}

        <main className="flex-1 overflow-y-auto p-3.5 pb-24 sm:p-8 sm:pb-8 lg:p-10">
          {activeTab === "Overview" && renderOverviewView()}
          {activeTab === "My tasks" && renderTasksView()}
          {activeTab === "Projects" && renderProjectsView()}
          {activeTab === "Calendar" && renderCalendarTab()}
          {activeTab === "Views" && renderViewsView()}
          {activeTab === "Collaboration" && renderCollaborationView()}
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav className="fixed bottom-0 left-0 right-0 z-30 flex h-16 items-center justify-around border-t border-[#dfe5dc] bg-[#fbfaf6]/95 px-2 py-1 backdrop-blur-md lg:hidden shadow-lg">
          <button
            onClick={() => setActiveTab("Overview")}
            className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 transition ${
              activeTab === "Overview" ? "text-[#176b61] font-bold" : "text-[#73817d]"
            }`}
          >
            <span className="text-base">✦</span>
            <span className="text-[10px]">Overview</span>
          </button>

          <button
            onClick={() => setActiveTab("My tasks")}
            className={`relative flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 transition ${
              activeTab === "My tasks" ? "text-[#176b61] font-bold" : "text-[#73817d]"
            }`}
          >
            <span className="text-base">☑</span>
            <span className="text-[10px]">Tasks</span>
            {openTasksCount > 0 && (
              <span className="absolute top-0.5 right-2 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[#ee725f] px-1 text-[9px] font-bold text-white">
                {openTasksCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("Projects")}
            className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 transition ${
              activeTab === "Projects" ? "text-[#176b61] font-bold" : "text-[#73817d]"
            }`}
          >
            <span className="text-base">▣</span>
            <span className="text-[10px]">Projects</span>
          </button>

          <button
            onClick={() => {
              if (activeTab !== "Views") setActiveTab("Views");
              else setViewType(viewType === "calendar" ? "kanban" : "calendar");
            }}
            className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 transition ${
              activeTab === "Views" || activeTab === "Calendar" ? "text-[#176b61] font-bold" : "text-[#73817d]"
            }`}
          >
            <span className="text-base">▦</span>
            <span className="text-[10px]">Views</span>
          </button>

          <button
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[#73817d] hover:text-[#31524b]"
          >
            <span className="text-base">☰</span>
            <span className="text-[10px]">Menu</span>
          </button>
        </nav>
      </div>

      {/* ---------------------------------------------------- */}
      {/* TASK CREATE / EDIT MODAL                             */}
      {/* ---------------------------------------------------- */}
      {showTaskModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#19312f]/45 backdrop-blur-xs p-4">
          <form
            onSubmit={saveTaskHandler}
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl sm:rounded-3xl border border-[#dfe5dc] bg-[#fbfaf6] p-4 sm:p-7 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-[#edf0eb] pb-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#ee725f]">
                  {showTaskModal === "new" ? "New task" : "Task detail"}
                </p>
                <h2 className="serif mt-1 text-2xl font-bold text-[#19312f]">Make the next step clear.</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowTaskModal(null)}
                className="text-2xl text-[#89938e] hover:text-[#19312f]"
              >
                ×
              </button>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <label className="block text-xs font-bold uppercase tracking-wider md:col-span-2">
                Title
                <input
                  autoFocus
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="What is the next clear step?"
                  className="mt-1.5 w-full rounded-xl border border-[#d6ddd6] bg-white px-4 py-3 text-sm text-[#19312f] outline-none focus:border-[#176b61]"
                />
              </label>

              <label className="block text-xs font-bold uppercase tracking-wider md:col-span-2">
                Description
                <textarea
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  rows={3}
                  placeholder="Add context, links, or a useful definition of done."
                  className="mt-1.5 w-full resize-none rounded-xl border border-[#d6ddd6] bg-white p-3 text-xs text-[#19312f] outline-none focus:border-[#176b61]"
                />
              </label>

              <label className="block text-xs font-bold uppercase tracking-wider">
                Project
                <select
                  value={taskProjectId}
                  onChange={(e) => setTaskProjectId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#d6ddd6] bg-white px-3 py-2.5 text-xs"
                >
                  {workspaceProjects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-bold uppercase tracking-wider">
                Parent task
                <select
                  value={taskParentId ?? ""}
                  onChange={(e) => setTaskParentId(e.target.value || null)}
                  className="mt-1.5 w-full rounded-xl border border-[#d6ddd6] bg-white px-3 py-2.5 text-xs"
                >
                  <option value="">Full task / no parent</option>
                  {workspaceTasks
                    .filter((t) => t.id !== showTaskModal)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        Subtask of: {t.title}
                      </option>
                    ))}
                </select>
              </label>

              <label className="block text-xs font-bold uppercase tracking-wider">
                Status
                <select
                  value={taskStatus}
                  onChange={(e) => setTaskStatus(e.target.value as TaskStatus)}
                  className="mt-1.5 w-full rounded-xl border border-[#d6ddd6] bg-white px-3 py-2.5 text-xs"
                >
                  <option value="todo">To do</option>
                  <option value="in-progress">In progress</option>
                  <option value="done">Done</option>
                </select>
              </label>

              <label className="block text-xs font-bold uppercase tracking-wider">
                Priority
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                  className="mt-1.5 w-full rounded-xl border border-[#d6ddd6] bg-white px-3 py-2.5 text-xs"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>

              <label className="block text-xs font-bold uppercase tracking-wider">
                Due date
                <input
                  type="date"
                  value={taskDueDate}
                  onChange={(e) => setTaskDueDate(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#d6ddd6] bg-white px-3 py-2 text-xs"
                />
              </label>

              <label className="block text-xs font-bold uppercase tracking-wider">
                Assignee
                <select
                  value={taskAssigneeId ?? ""}
                  onChange={(e) => setTaskAssigneeId(e.target.value || null)}
                  className="mt-1.5 w-full rounded-xl border border-[#d6ddd6] bg-white px-3 py-2.5 text-xs"
                >
                  <option value="">Unassigned</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-bold uppercase tracking-wider md:col-span-2">
                Labels / tags
                <input
                  value={taskLabels}
                  onChange={(e) => setTaskLabels(e.target.value)}
                  placeholder="design, review, urgent"
                  className="mt-1.5 w-full rounded-xl border border-[#d6ddd6] bg-white px-4 py-2.5 text-xs text-[#19312f] outline-none"
                />
              </label>

              <div className="md:col-span-2">
                <p className="text-xs font-bold uppercase tracking-wider">Attachments</p>
                <input
                  type="file"
                  multiple
                  onChange={attachFilesHandler}
                  className="mt-1.5 block w-full rounded-xl border border-dashed border-[#b7c7bc] bg-white px-3 py-2.5 text-xs text-[#647470]"
                />
                {taskAttachments.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {taskAttachments.map((att, idx) => (
                      <span
                        key={`${att.name}-${idx}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#e7ede5] px-3 py-1 text-xs text-[#31524b]"
                      >
                        <span>{att.name}</span>
                        <button
                          type="button"
                          onClick={() => setTaskAttachments((prev) => prev.filter((_, i) => i !== idx))}
                          className="font-bold text-[#c35448]"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#edf0eb] pt-4">
              <div className="flex gap-2">
                {showTaskModal !== "new" && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const t = workspaceTasks.find((item) => item.id === showTaskModal);
                        if (t) convertTaskHierarchy(t);
                        setShowTaskModal(null);
                      }}
                      className="text-xs font-semibold text-[#31524b] hover:underline"
                    >
                      {taskParentId ? "Convert to full task" : "Convert to subtask"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (showTaskModal) dispatch(deleteTask(showTaskModal));
                        setShowTaskModal(null);
                      }}
                      className="text-xs font-semibold text-[#c35448] hover:underline"
                    >
                      Delete
                    </button>
                  </>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowTaskModal(null)}
                  className="rounded-xl border border-[#cbd8ce] px-4 py-2 text-xs font-semibold text-[#31524b]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#176b61] px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#12574f]"
                >
                  Save task
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* PROJECT CREATE / EDIT MODAL                          */}
      {/* ---------------------------------------------------- */}
      {showProjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#19312f]/45 backdrop-blur-xs p-4">
          <form
            onSubmit={saveProjectHandler}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl sm:rounded-3xl border border-[#dfe5dc] bg-[#fbfaf6] p-4 sm:p-7 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-[#edf0eb] pb-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#ee725f]">
                  {showProjectModal === "new" ? "New project" : "Edit project"}
                </p>
                <h2 className="serif mt-1 text-2xl font-bold text-[#19312f]">Give the work a home.</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowProjectModal(null)}
                className="text-2xl text-[#89938e] hover:text-[#19312f]"
              >
                ×
              </button>
            </div>

            <div className="mt-6 space-y-4">
              <label className="block text-xs font-bold uppercase tracking-wider">
                Project name
                <input
                  autoFocus
                  required
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#d6ddd6] bg-white px-4 py-3 text-sm text-[#19312f] outline-none focus:border-[#176b61]"
                />
              </label>

              <div className="grid grid-cols-[80px_1fr] gap-3">
                <label className="block text-xs font-bold uppercase tracking-wider">
                  Icon
                  <input
                    value={projectIcon}
                    onChange={(e) => setProjectIcon(e.target.value)}
                    maxLength={2}
                    className="mt-1.5 w-full rounded-xl border border-[#d6ddd6] bg-white px-2 py-2 text-center text-lg outline-none"
                  />
                </label>

                <label className="block text-xs font-bold uppercase tracking-wider">
                  Template
                  {showProjectModal === "new" ? (
                    <select
                      value={projectTemplate}
                      onChange={(e) => setProjectTemplate(e.target.value as keyof typeof projectTemplates)}
                      className="mt-1.5 w-full rounded-xl border border-[#d6ddd6] bg-white px-3 py-2.5 text-xs"
                    >
                      <option value="Blank">Blank</option>
                      <option value="Website launch">Website launch</option>
                      <option value="Research sprint">Research sprint</option>
                      <option value="Content calendar">Content calendar</option>
                    </select>
                  ) : (
                    <span className="mt-1.5 block rounded-xl bg-[#f0f4ee] px-4 py-2.5 text-xs text-[#89938e]">
                      Templates apply when creating
                    </span>
                  )}
                </label>
              </div>

              <label className="block text-xs font-bold uppercase tracking-wider">
                Description
                <textarea
                  value={projectDescription}
                  onChange={(e) => setProjectDescription(e.target.value)}
                  rows={3}
                  placeholder="What is this project here to accomplish?"
                  className="mt-1.5 w-full resize-none rounded-xl border border-[#d6ddd6] bg-white p-3 text-xs text-[#19312f] outline-none"
                />
              </label>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider">Color</p>
                <div className="mt-2 flex gap-2">
                  {["#ea765f", "#4b8f83", "#d39c40", "#b85f4e", "#6b6cb0"].map((option) => (
                    <button
                      type="button"
                      key={option}
                      onClick={() => setProjectColor(option)}
                      className={`h-8 w-8 rounded-full border-2 transition ${
                        projectColor === option ? "border-[#ee725f] scale-110" : "border-transparent"
                      }`}
                      style={{ background: option }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider">Assigned members</p>
                <div className="mt-2 space-y-1.5">
                  {members.map((member) => (
                    <label key={member.id} className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={projectMemberIds.includes(member.id)}
                        onChange={() =>
                          setProjectMemberIds((prev) =>
                            prev.includes(member.id) ? prev.filter((id) => id !== member.id) : [...prev, member.id]
                          )
                        }
                        className="h-4 w-4 accent-[#176b61]"
                      />
                      <span>{member.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-7 flex items-center justify-end gap-2 border-t border-[#edf0eb] pt-4">
              <button
                type="button"
                onClick={() => setShowProjectModal(null)}
                className="rounded-xl border border-[#cbd8ce] px-4 py-2 text-xs font-semibold text-[#31524b]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#176b61] px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#12574f]"
              >
                {showProjectModal === "new" ? "Create project" : "Save project"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* WORKSPACE SETTINGS & CREATION MODAL                  */}
      {/* ---------------------------------------------------- */}
      {showWorkspaceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#19312f]/45 backdrop-blur-xs p-4">
          <form
            onSubmit={showWorkspaceModal === "create" ? createWorkspaceHandler : saveWorkspaceSettingsHandler}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl sm:rounded-3xl border border-[#dfe5dc] bg-[#fbfaf6] p-4 sm:p-7 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-[#edf0eb] pb-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#ee725f]">
                  {showWorkspaceModal === "create" ? "New space" : "Workspace settings"}
                </p>
                <h2 className="serif mt-1 text-2xl font-bold text-[#19312f]">
                  {showWorkspaceModal === "create" ? "Create a workspace." : "Shape this space."}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowWorkspaceModal(null)}
                className="text-2xl text-[#89938e] hover:text-[#19312f]"
              >
                ×
              </button>
            </div>

            <div className="mt-6 space-y-4">
              <label className="block text-xs font-bold uppercase tracking-wider">
                Workspace name
                <input
                  autoFocus
                  required
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  disabled={showWorkspaceModal !== "create" && !canManage}
                  className="mt-1.5 w-full rounded-xl border border-[#d6ddd6] bg-white px-4 py-3 text-sm text-[#19312f] outline-none focus:border-[#176b61]"
                />
              </label>

              <div className="grid grid-cols-[80px_1fr] gap-3">
                <label className="block text-xs font-bold uppercase tracking-wider">
                  Icon
                  <input
                    value={workspaceIcon}
                    onChange={(e) => setWorkspaceIcon(e.target.value)}
                    maxLength={2}
                    disabled={showWorkspaceModal !== "create" && !canManage}
                    className="mt-1.5 w-full rounded-xl border border-[#d6ddd6] bg-white px-2 py-2 text-center text-lg outline-none"
                  />
                </label>

                <label className="block text-xs font-bold uppercase tracking-wider">
                  Default view
                  <select
                    value={workspaceView}
                    onChange={(e) => setWorkspaceView(e.target.value)}
                    disabled={showWorkspaceModal !== "create" && !canManage}
                    className="mt-1.5 w-full rounded-xl border border-[#d6ddd6] bg-white px-3 py-2 text-xs"
                  >
                    <option>Overview</option>
                    <option>My tasks</option>
                    <option>Projects</option>
                    <option>Calendar</option>
                  </select>
                </label>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider">Workspace color</p>
                <div className="mt-2 flex gap-2">
                  {["#19312f", "#b85f4e", "#4b8f83", "#d39c40", "#6b6cb0"].map((option) => (
                    <button
                      type="button"
                      key={option}
                      onClick={() => setWorkspaceColor(option)}
                      disabled={showWorkspaceModal !== "create" && !canManage}
                      className={`h-8 w-8 rounded-full border-2 transition ${
                        workspaceColor === option ? "border-[#ee725f] scale-110" : "border-transparent"
                      }`}
                      style={{ background: option }}
                    />
                  ))}
                </div>
              </div>

              {showWorkspaceModal === "settings" && (
                <div className="border-t border-[#edf0eb] pt-4">
                  <p className="text-xs font-bold uppercase tracking-wider">
                    Members <span className="font-normal text-[#89938e]">{activeWorkspace.memberIds.length}</span>
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {activeWorkspace.memberIds.map((id) => {
                      const member = mockUsers.find((item) => item.id === id) || (currentUser.id === id ? currentUser : null);
                      return member ? (
                        <span key={id} className="flex items-center gap-2 rounded-full bg-white px-2.5 py-1 text-xs border border-[#edf0eb]">
                          <Avatar user={member} size="small" />
                          {member.name}
                        </span>
                      ) : null;
                    })}
                  </div>

                  {canManage && (
                    <div className="mt-3 flex gap-2">
                      <select
                        value={inviteId}
                        onChange={(e) => setInviteId(e.target.value)}
                        className="flex-1 rounded-xl border border-[#d6ddd6] bg-white px-3 py-2 text-xs"
                      >
                        <option value="">Invite a mock user...</option>
                        {mockUsers
                          .filter((m) => !activeWorkspace.memberIds.includes(m.id))
                          .map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name}
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        onClick={inviteMemberHandler}
                        className="rounded-xl bg-[#d9e6ce] px-3.5 py-2 text-xs font-bold text-[#31524b] hover:bg-[#cbd8ce]"
                      >
                        Invite
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-8 flex items-center justify-between border-t border-[#edf0eb] pt-4">
              {showWorkspaceModal === "settings" && workspaces.length > 1 && canManage ? (
                <button
                  type="button"
                  onClick={deleteWorkspaceHandler}
                  className="text-xs font-semibold text-[#c35448] hover:underline"
                >
                  Delete workspace
                </button>
              ) : (
                <span />
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowWorkspaceModal(null)}
                  className="rounded-xl border border-[#cbd8ce] px-4 py-2 text-xs font-semibold text-[#31524b]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={showWorkspaceModal !== "create" && !canManage}
                  className="rounded-xl bg-[#176b61] px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#12574f] disabled:opacity-40"
                >
                  {showWorkspaceModal === "create" ? "Create workspace" : "Save changes"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* PROFILE MODAL                                        */}
      {/* ---------------------------------------------------- */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#19312f]/45 backdrop-blur-xs p-4">
          <form
            onSubmit={saveProfile}
            className="w-full max-w-md rounded-2xl sm:rounded-3xl border border-[#dfe5dc] bg-[#fbfaf6] p-4 sm:p-7 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-[#edf0eb] pb-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#ee725f]">Your details</p>
                <h2 className="serif mt-1 text-2xl font-bold text-[#19312f]">Profile settings</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="text-2xl text-[#89938e] hover:text-[#19312f]"
              >
                ×
              </button>
            </div>

            <div className="mt-6 flex items-center gap-4">
              <Avatar user={{ ...currentUser, name: profileName }} size="large" />
              <div>
                <p className="text-sm font-semibold text-[#19312f]">Profile photo</p>
                <p className="text-xs text-[#89938e]">Your initials are used for now.</p>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              <label className="block text-xs font-bold uppercase tracking-wider">
                Name
                <input
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#d6ddd6] bg-white px-4 py-2.5 text-sm text-[#19312f] outline-none focus:border-[#176b61]"
                />
              </label>

              <label className="block text-xs font-bold uppercase tracking-wider">
                Email
                <input
                  value={profileEmail}
                  onChange={(e) => setProfileEmail(e.target.value)}
                  type="email"
                  className="mt-1.5 w-full rounded-xl border border-[#d6ddd6] bg-white px-4 py-2.5 text-sm text-[#19312f] outline-none focus:border-[#176b61]"
                />
              </label>
            </div>

            <div className="mt-6 border-t border-[#edf0eb] pt-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#93a09a]">
                Switch demo profile
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {mockUsers.map((profile) => (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => changeUser(profile)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#dfe5dc] bg-white px-2.5 py-1 text-xs hover:bg-[#f0f4ee]"
                  >
                    <Avatar user={profile} size="small" />
                    <span>{profile.name}</span>
                    {profile.id === currentUser.id && <span className="text-[#176b61]">✓</span>}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="mt-6 w-full rounded-xl bg-[#176b61] py-3 text-xs font-bold text-white shadow-xs hover:bg-[#12574f]"
            >
              Save changes
            </button>
          </form>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* SEARCH & ACCESS DIALOG                               */}
      {/* ---------------------------------------------------- */}
      {showSearchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#19312f]/45 backdrop-blur-xs p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl sm:rounded-3xl border border-[#dfe5dc] bg-[#fbfaf6] p-4 sm:p-7 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#edf0eb] pb-4">
              <div className="flex rounded-xl bg-[#f0f4ee] p-1">
                <button
                  onClick={() => setSearchTab("search")}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                    searchTab === "search" ? "bg-white text-[#176b61] shadow-2xs" : "text-[#89938e]"
                  }`}
                >
                  Global search & filters
                </button>
                <button
                  onClick={() => setSearchTab("access")}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                    searchTab === "access" ? "bg-white text-[#176b61] shadow-2xs" : "text-[#89938e]"
                  }`}
                >
                  Roles & permissions
                </button>
              </div>
              <button onClick={() => setShowSearchModal(false)} className="text-xl text-[#89938e]">
                ×
              </button>
            </div>

            {searchTab === "search" ? (
              <div className="mt-5 space-y-4">
                <input
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks, projects, workspaces..."
                  className="w-full rounded-lg border border-[#d6ddd6] bg-white px-3 py-2.5 text-xs outline-none focus:border-[#176b61]"
                />

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <select
                    value={filterAssignee}
                    onChange={(e) => setFilterAssignee(e.target.value)}
                    className="rounded-lg border border-[#d6ddd6] bg-white px-2.5 py-2 text-xs"
                  >
                    <option value="">All assignees</option>
                    {mockUsers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={filterLabel}
                    onChange={(e) => setFilterLabel(e.target.value)}
                    className="rounded-lg border border-[#d6ddd6] bg-white px-2.5 py-2 text-xs"
                  >
                    <option value="">All labels</option>
                    {Array.from(new Set(workspaceTasks.flatMap((t) => t.labels))).map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>

                  <select
                    value={filterPriority}
                    onChange={(e) => setFilterPriority(e.target.value)}
                    className="rounded-lg border border-[#d6ddd6] bg-white px-2.5 py-2 text-xs"
                  >
                    <option value="">All priorities</option>
                    <option value="high">high</option>
                    <option value="medium">medium</option>
                    <option value="low">low</option>
                  </select>

                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="rounded-lg border border-[#d6ddd6] bg-white px-2.5 py-2 text-xs"
                  >
                    <option value="">All statuses</option>
                    <option value="todo">To do</option>
                    <option value="in-progress">In progress</option>
                    <option value="done">Done</option>
                  </select>

                  <input
                    type="date"
                    value={filterFrom}
                    onChange={(e) => setFilterFrom(e.target.value)}
                    className="rounded-lg border border-[#d6ddd6] bg-white px-2.5 py-2 text-xs"
                    aria-label="Due from"
                  />

                  <input
                    type="date"
                    value={filterTo}
                    onChange={(e) => setFilterTo(e.target.value)}
                    className="rounded-lg border border-[#d6ddd6] bg-white px-2.5 py-2 text-xs"
                    aria-label="Due to"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={filterSort}
                    onChange={(e) => setFilterSort(e.target.value)}
                    className="rounded-lg border border-[#d6ddd6] bg-white px-2.5 py-2 text-xs"
                  >
                    <option value="dueDate">Sort due date</option>
                    <option value="priority">Sort priority</option>
                    <option value="createdAt">Sort created date</option>
                    <option value="title">Sort alphabetical</option>
                  </select>

                  <input
                    value={filterPresetName}
                    onChange={(e) => setFilterPresetName(e.target.value)}
                    placeholder="Preset name"
                    className="w-28 rounded-lg border border-[#d6ddd6] bg-white px-2.5 py-2 text-xs outline-none"
                  />

                  <button
                    onClick={savePresetHandler}
                    className="rounded-lg bg-[#176b61] px-3 py-2 text-xs font-bold text-white"
                  >
                    Save preset
                  </button>

                  {Object.keys(filterPresets).map((pName) => (
                    <button
                      key={pName}
                      onClick={() => loadPresetHandler(pName)}
                      className="rounded-lg bg-[#e7ede5] px-2 py-2 text-xs text-[#31524b]"
                    >
                      {pName}
                    </button>
                  ))}
                </div>

                <div className="mt-4 max-h-64 space-y-1 overflow-y-auto pr-1">
                  {matchingWorkspaces.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        handleSelectWorkspace(item);
                        setShowSearchModal(false);
                      }}
                      className="cursor-pointer border-b border-[#edf0eb] py-2 text-xs font-bold text-[#31524b] hover:text-[#176b61]"
                    >
                      Workspace: {item.name}
                    </div>
                  ))}

                  {matchingProjects.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        setViewProjectId(item.id);
                        setActiveTab("Views");
                        setShowSearchModal(false);
                      }}
                      className="cursor-pointer border-b border-[#edf0eb] py-2 text-xs text-[#647470] hover:text-[#176b61]"
                    >
                      Project: {item.name}
                    </div>
                  ))}

                  {filteredSearchTasks.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => {
                        openEditTask(t);
                        setShowSearchModal(false);
                      }}
                      className="flex cursor-pointer items-center gap-3 border-b border-[#edf0eb] py-2 hover:bg-white"
                    >
                      <span className="flex-1 text-xs text-[#31524b]">
                        {t.title}
                        <small className="ml-2 text-xs text-[#89938e]">
                          {workspaceProjects.find((project) => project.id === t.projectId)?.name}
                        </small>
                      </span>
                      <span className="text-[10px] text-[#89938e]">{t.status}</span>
                    </div>
                  ))}

                  {!filteredSearchTasks.length && !matchingProjects.length && !matchingWorkspaces.length && (
                    <p className="py-6 text-center text-xs text-[#89938e]">No matching records.</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <div className="rounded-xl bg-[#e7ede5] p-3 text-xs">
                  <p className="text-sm font-bold text-[#31524b]">
                    Your role: <span className="capitalize">{role}</span>
                  </p>
                  <p className="mt-1 text-[#647470]">
                    {canManage
                      ? "You can manage members and workspace settings."
                      : "Viewer access is read-only. Edit and delete controls are restricted."}
                  </p>
                </div>

                <div className="space-y-2">
                  {activeWorkspace.memberIds.map((memberId) => {
                    const member = mockUsers.find((item) => item.id === memberId) || (currentUser.id === memberId ? currentUser : null);
                    if (!member) return null;
                    const memberRole = workspaceRole(activeWorkspace, memberId);

                    return (
                      <div
                        key={memberId}
                        className="flex items-center gap-3 rounded-xl border border-[#edf0eb] bg-white px-3 py-2 text-xs"
                      >
                        <Avatar user={member} size="small" />
                        <span className="flex-1 font-medium">{member.name}</span>
                        {canManage ? (
                          <select
                            value={memberRole}
                            onChange={(e) =>
                              dispatch(
                                setMemberRole({
                                  workspaceId: activeWorkspace.id,
                                  userId: memberId,
                                  role: e.target.value as Role,
                                })
                              )
                            }
                            className="rounded-lg border border-[#d6ddd6] bg-white px-2.5 py-1 text-xs outline-none"
                          >
                            <option value="owner">Owner</option>
                            <option value="admin">Admin</option>
                            <option value="member">Member</option>
                            <option value="viewer">Viewer</option>
                          </select>
                        ) : (
                          <span className="capitalize text-[#89938e]">{memberRole}</span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {!canManage && (
                  <p className="rounded-xl bg-[#fff0e9] p-3 text-xs font-semibold text-[#c35448]">
                    Access denied: only owners and admins can assign roles.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* DATA & OFFLINE DRAWER                                */}
      {/* ---------------------------------------------------- */}
      {showDataModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#19312f]/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl sm:rounded-3xl border border-[#dfe5dc] bg-[#fbfaf6] p-4 sm:p-7 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#edf0eb] pb-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#93a09a]">Data & offline</p>
                <h3 className="serif text-2xl font-bold text-[#19312f]">Your space travels with you.</h3>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  isOnline ? "bg-[#e7ede5] text-[#31524b]" : "bg-[#fff0e9] text-[#c35448]"
                }`}
              >
                {isOnline ? "Connected" : "Offline"}
              </span>
            </div>

            <p className="mt-3 text-xs leading-5 text-[#647470]">
              State is saved locally and mirrored to IndexedDB on this device.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                onClick={syncNowHandler}
                disabled={isSyncing}
                className="rounded-xl bg-[#176b61] px-3 py-2.5 text-xs font-bold text-white disabled:opacity-60"
              >
                {isSyncing ? "Syncing..." : "↻ Sync now"}
              </button>

              <button
                onClick={downloadExport}
                className="rounded-xl bg-[#e7ede5] px-3 py-2.5 text-xs font-bold text-[#31524b]"
              >
                ↓ Export JSON
              </button>

              <label className="cursor-pointer rounded-xl border border-[#cbd8ce] px-3 py-2.5 text-center text-xs font-bold text-[#31524b] hover:bg-white">
                ↑ Import JSON
                <input type="file" accept="application/json,.json" onChange={importFileHandler} className="hidden" />
              </label>

              <button
                onClick={clearAllDataHandler}
                className="rounded-xl bg-[#fff0e9] px-3 py-2.5 text-xs font-bold text-[#c35448]"
              >
                Clear all data
              </button>
            </div>

            {lastSyncTime && <p className="mt-3 text-[10px] text-[#89938e]">Last sync: {lastSyncTime}</p>}

            {syncMessage && (
              <p className="mt-3 rounded-xl bg-white p-3 text-xs font-semibold text-[#31524b] border border-[#edf0eb]">
                {syncMessage}
              </p>
            )}

            <div className="mt-5 flex justify-end">
              <button
                onClick={() => setShowDataModal(false)}
                className="rounded-xl border border-[#cbd8ce] px-4 py-1.5 text-xs font-semibold text-[#31524b]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* SETTINGS MODAL                                       */}
      {/* ---------------------------------------------------- */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#19312f]/45 backdrop-blur-xs p-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl sm:rounded-3xl border border-[#dfe5dc] bg-[#fbfaf6] p-4 sm:p-7 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#edf0eb] pb-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#93a09a]">Settings</p>
                <h2 className="serif text-2xl font-bold text-[#19312f]">Tune your workspace.</h2>
              </div>
              <button onClick={() => setShowSettingsModal(false)} className="text-xl text-[#89938e]">
                ×
              </button>
            </div>

            <div className="mt-5 flex rounded-xl bg-[#f0f4ee] p-1">
              <button
                onClick={() => setSettingsTab("app")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
                  settingsTab === "app" ? "bg-white text-[#176b61] shadow-2xs" : "text-[#89938e]"
                }`}
              >
                App
              </button>
              <button
                onClick={() => setSettingsTab("workspace")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
                  settingsTab === "workspace" ? "bg-white text-[#176b61] shadow-2xs" : "text-[#89938e]"
                }`}
              >
                Workspace
              </button>
              <button
                onClick={() => setSettingsTab("danger")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
                  settingsTab === "danger" ? "bg-white text-[#c35448] shadow-2xs" : "text-[#89938e]"
                }`}
              >
                Danger zone
              </button>
            </div>

            {settingsTab === "app" && (
              <div className="mt-5 space-y-4 text-xs">
                <div>
                  <p className="font-semibold text-[#31524b]">Appearance</p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {(["light", "dark"] as const).map((item) => (
                      <button
                        key={item}
                        onClick={() => {
                          setTheme(item);
                          localStorage.setItem("morrow-theme", item);
                          document.documentElement.dataset.theme = item;
                        }}
                        className={`rounded-xl border px-3 py-2.5 text-left font-semibold capitalize ${
                          theme === item
                            ? "border-[#176b61] bg-[#e7ede5] text-[#176b61]"
                            : "border-[#dfe5dc] bg-white text-[#647470]"
                        }`}
                      >
                        {item === "light" ? "☀ " : "☾ "}
                        {item} theme
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block font-semibold text-[#31524b]">
                  Default view
                  <select
                    value={defaultAppView}
                    onChange={(e) => {
                      setDefaultAppView(e.target.value);
                      localStorage.setItem("morrow-default-view", e.target.value);
                    }}
                    className="mt-1.5 w-full rounded-xl border border-[#d6ddd6] bg-white px-3 py-2 text-xs outline-none"
                  >
                    <option>Overview</option>
                    <option>My tasks</option>
                    <option>Projects</option>
                    <option>Calendar</option>
                  </select>
                </label>

                <div>
                  <p className="font-semibold text-[#31524b]">Notification preferences</p>
                  <div className="mt-2 space-y-2 rounded-xl border border-[#edf0eb] bg-white p-3">
                    {(["assignment", "mention", "due"] as NotificationType[]).map((type) => (
                      <label key={type} className="flex items-center justify-between text-xs text-[#647470]">
                        <span className="capitalize">{type} alerts</span>
                        <input
                          type="checkbox"
                          checked={notificationPreferences[type]}
                          onChange={(e) => dispatch(setNotificationPreference({ type, enabled: e.target.checked }))}
                          className="h-4 w-4 accent-[#176b61]"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {settingsTab === "workspace" && (
              <form onSubmit={saveWorkspaceSettingsHandler} className="mt-5 space-y-4 text-xs">
                <p className="text-[#647470]">
                  Editing: <strong>{activeWorkspace.name}</strong>
                </p>

                <label className="block font-semibold">
                  Workspace name
                  <input
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    disabled={!canManage}
                    className="mt-1.5 w-full rounded-xl border border-[#d6ddd6] bg-white px-3 py-2 text-xs outline-none"
                  />
                </label>

                <div className="grid grid-cols-[80px_1fr] gap-3">
                  <label className="block font-semibold">
                    Icon
                    <input
                      value={workspaceIcon}
                      onChange={(e) => setWorkspaceIcon(e.target.value)}
                      maxLength={2}
                      disabled={!canManage}
                      className="mt-1.5 w-full rounded-xl border border-[#d6ddd6] bg-white px-3 py-2 text-center text-lg outline-none"
                    />
                  </label>

                  <label className="block font-semibold">
                    Default view
                    <select
                      value={workspaceView}
                      onChange={(e) => setWorkspaceView(e.target.value)}
                      disabled={!canManage}
                      className="mt-1.5 w-full rounded-xl border border-[#d6ddd6] bg-white px-3 py-2 text-xs outline-none"
                    >
                      <option>Overview</option>
                      <option>My tasks</option>
                      <option>Projects</option>
                      <option>Calendar</option>
                    </select>
                  </label>
                </div>

                <div>
                  <p className="font-semibold">Color</p>
                  <div className="mt-2 flex gap-2">
                    {["#19312f", "#b85f4e", "#4b8f83", "#d39c40", "#6b6cb0"].map((option) => (
                      <button
                        type="button"
                        key={option}
                        onClick={() => setWorkspaceColor(option)}
                        disabled={!canManage}
                        className={`h-8 w-8 rounded-full border-2 ${
                          workspaceColor === option ? "border-[#ee725f] scale-110" : "border-transparent"
                        }`}
                        style={{ background: option }}
                      />
                    ))}
                  </div>
                </div>

                {!canManage && (
                  <p className="rounded-xl bg-[#fff0e9] p-3 text-xs font-semibold text-[#c35448]">
                    Access denied: viewer access is read-only.
                  </p>
                )}

                <button
                  type="submit"
                  disabled={!canManage}
                  className="w-full rounded-xl bg-[#176b61] py-2.5 font-semibold text-white disabled:opacity-40"
                >
                  Save workspace settings
                </button>
              </form>
            )}

            {settingsTab === "danger" && (
              <div className="mt-5 space-y-4 text-xs">
                <div className="rounded-xl border border-[#f1c1a9] bg-[#fff7f2] p-4">
                  <p className="font-bold text-[#c35448]">Delete project</p>
                  <p className="mt-1 text-[11px] leading-4 text-[#8e6258]">
                    Deletes the project and all tasks inside it.
                  </p>
                  <select
                    value={selectedDangerProjectId}
                    onChange={(e) => setSelectedDangerProjectId(e.target.value)}
                    className="mt-3 w-full rounded-xl border border-[#f1c1a9] bg-white px-3 py-2 text-xs"
                  >
                    <option value="">Choose a project</option>
                    {workspaceProjects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => {
                      const p = workspaceProjects.find((item) => item.id === selectedDangerProjectId);
                      if (p) deleteProjectHandler(p);
                      setSelectedDangerProjectId("");
                    }}
                    disabled={!canManage || !selectedDangerProjectId}
                    className="mt-3 rounded-xl bg-[#c35448] px-4 py-2 font-bold text-white disabled:opacity-40"
                  >
                    Delete project
                  </button>
                </div>

                <div className="rounded-xl border border-[#f1c1a9] bg-[#fff7f2] p-4">
                  <p className="font-bold text-[#c35448]">Delete workspace</p>
                  <p className="mt-1 text-[11px] leading-4 text-[#8e6258]">
                    This cannot be undone and removes all workspace content.
                  </p>
                  <button
                    onClick={deleteWorkspaceHandler}
                    disabled={!canManage || workspaces.length <= 1}
                    className="mt-3 rounded-xl bg-[#c35448] px-4 py-2 font-bold text-white disabled:opacity-40"
                  >
                    Delete {activeWorkspace.name}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* COMMAND PALETTE (⌘K)                                 */}
      {/* ---------------------------------------------------- */}
      {showCommandPalette && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#19312f]/45 backdrop-blur-xs p-4 pt-[12vh]"
          onClick={() => setShowCommandPalette(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#dfe5dc] bg-[#fbfaf6] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="border-b border-[#edf0eb] px-4 py-3">
              <input
                autoFocus
                placeholder="Type a command..."
                className="w-full bg-transparent text-base outline-none text-[#19312f]"
              />
            </div>
            <div className="p-2 space-y-0.5">
              <button
                onClick={() => {
                  openCreateTask();
                  setShowCommandPalette(false);
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#31524b] hover:bg-[#e7ede5]"
              >
                <span>Create new task</span>
                <kbd className="text-[10px] text-[#89938e]">N</kbd>
              </button>
              <button
                onClick={() => {
                  handleSelectView("kanban");
                  setActiveTab("Views");
                  setShowCommandPalette(false);
                }}
                className="w-full rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#31524b] hover:bg-[#e7ede5]"
              >
                Open Kanban view
              </button>
              <button
                onClick={() => {
                  handleSelectView("list");
                  setActiveTab("Views");
                  setShowCommandPalette(false);
                }}
                className="w-full rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#31524b] hover:bg-[#e7ede5]"
              >
                Open List view
              </button>
              <button
                onClick={() => {
                  setViewType("calendar");
                  setActiveTab("Views");
                  setShowCommandPalette(false);
                }}
                className="w-full rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#31524b] hover:bg-[#e7ede5]"
              >
                Open Calendar view
              </button>
              <button
                onClick={() => {
                  toggleTheme();
                  setShowCommandPalette(false);
                }}
                className="w-full rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#31524b] hover:bg-[#e7ede5]"
              >
                Toggle {theme === "light" ? "dark" : "light"} theme
              </button>
              <button
                onClick={() => {
                  setMobileMenuOpen(true);
                  setShowCommandPalette(false);
                }}
                className="w-full rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#31524b] hover:bg-[#e7ede5]"
              >
                Open navigation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* HELP CENTER MODAL                                    */}
      {/* ---------------------------------------------------- */}
      {showHelpCenter && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#19312f]/45 backdrop-blur-xs p-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl sm:rounded-3xl border border-[#dfe5dc] bg-[#fbfaf6] p-4 sm:p-7 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#edf0eb] pb-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#ee725f]">Support</p>
                <h3 className="serif text-2xl font-bold text-[#19312f]">Help center</h3>
              </div>
              <button onClick={() => setShowHelpCenter(false)} className="text-xl text-[#89938e]">
                ×
              </button>
            </div>

            <div className="mt-5 space-y-4 text-xs">
              <div className="rounded-xl border border-[#edf0eb] bg-white p-4">
                <p className="font-bold text-[#31524b]">Keyboard shortcuts</p>
                <ul className="mt-2 space-y-1.5 text-[#647470]">
                  <li className="flex justify-between">
                    <span>Quick search / Command palette</span>
                    <kbd className="rounded bg-[#f0f4ee] px-1.5 py-0.5 text-[10px]">⌘K / Ctrl+K</kbd>
                  </li>
                  <li className="flex justify-between">
                    <span>New task creator</span>
                    <kbd className="rounded bg-[#f0f4ee] px-1.5 py-0.5 text-[10px]">N</kbd>
                  </li>
                  <li className="flex justify-between">
                    <span>Close popups & drawers</span>
                    <kbd className="rounded bg-[#f0f4ee] px-1.5 py-0.5 text-[10px]">Esc</kbd>
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-[#edf0eb] bg-white p-4">
                <p className="font-bold text-[#31524b]">Workspace roles</p>
                <p className="mt-1 text-[#647470]">
                  <strong>Owner & Admin:</strong> Full permissions to create, update, delete workspaces, projects, tasks, and assign roles.
                  <br />
                  <strong>Member:</strong> Full access to manage tasks and projects.
                  <br />
                  <strong>Viewer:</strong> Read-only access across the workspace.
                </p>
              </div>

              <div className="rounded-xl border border-[#edf0eb] bg-white p-4">
                <p className="font-bold text-[#31524b]">Offline & data backups</p>
                <p className="mt-1 text-[#647470]">
                  Your data is mirrored to browser localStorage and IndexedDB. You can export complete JSON backups or import state anytime via the Data & Offline panel.
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowHelpCenter(false)}
              className="mt-6 w-full rounded-xl bg-[#176b61] py-2.5 text-xs font-bold text-white shadow-xs"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* TOASTS & NOTICES                                     */}
      {/* ---------------------------------------------------- */}
      {toastMessage && (
        <div className="fixed bottom-20 sm:bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-4 rounded-xl bg-[#19312f] px-4 sm:px-5 py-2.5 sm:py-3 text-xs font-semibold text-white shadow-xl max-w-[90vw]">
          <span>{toastMessage}</span>
          <button onClick={notifyUndo} className="text-[#f1c1a9] underline hover:text-white">
            Undo
          </button>
        </div>
      )}

      {notice && (
        <div className="fixed bottom-24 sm:bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#19312f] px-4 py-3 text-xs font-semibold text-white shadow-xl max-w-[90vw]">
          {notice}
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* CONFIRMATION MODAL HOST                              */}
      {/* ---------------------------------------------------- */}
      <ConfirmationHost />
    </div>
  );
}

// ==========================================
// CONFIRMATION HOST
// ==========================================

function ConfirmationHost() {
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  useEffect(() => {
    const handler = (event: Event) => setConfirmation((event as CustomEvent<Confirmation>).detail);
    window.addEventListener("morrow:confirm", handler);
    return () => window.removeEventListener("morrow:confirm", handler);
  }, []);

  if (!confirmation) return null;

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-[#19312f]/50 backdrop-blur-xs p-5">
      <div className="w-full max-w-sm rounded-2xl sm:rounded-3xl border border-[#dfe5dc] bg-[#fbfaf6] p-4 sm:p-6 shadow-2xl">
        <p className="text-xs font-bold uppercase tracking-widest text-[#ee725f]">Confirm action</p>
        <h2 className="serif mt-2 text-2xl font-bold text-[#19312f]">{confirmation.title}</h2>
        <p className="mt-3 text-xs leading-6 text-[#647470]">{confirmation.message}</p>
        <div className="mt-6 flex justify-end gap-2">
          <button
            onClick={() => setConfirmation(null)}
            className="rounded-xl border border-[#cbd8ce] px-4 py-2.5 text-xs font-semibold text-[#31524b]"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              const action = confirmation.confirm;
              setConfirmation(null);
              action();
            }}
            className="rounded-xl bg-[#c35448] px-4 py-2.5 text-xs font-semibold text-white"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// LOADING SKELETON
// ==========================================

function LoadingSkeleton() {
  return (
    <div className="min-h-screen animate-pulse bg-[#f7f5ef] p-8">
      <div className="h-10 w-40 rounded-xl bg-[#e7ede5]" />
      <div className="mx-auto mt-20 max-w-5xl">
        <div className="h-12 w-72 rounded-xl bg-[#e7ede5]" />
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <div className="h-52 rounded-2xl bg-[#e7ede5]" />
          <div className="h-52 rounded-2xl bg-[#e7ede5]" />
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <div className="h-36 rounded-2xl bg-[#e7ede5]" />
          <div className="h-36 rounded-2xl bg-[#e7ede5]" />
          <div className="h-36 rounded-2xl bg-[#e7ede5]" />
        </div>
      </div>
    </div>
  );
}

// ==========================================
// APP ROOT
// ==========================================

function App() {
  const dispatch = useDispatch<AppDispatch>();
  const { user, hydrated } = useSelector((state: RootState) => state.session);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const id = localStorage.getItem("morrow-session");
    dispatch(hydrate(localUsers().find((p) => p.id === id) ?? null));
  }, [dispatch]);

  useEffect(() => {
    if (hydrated) {
      const timer = window.setTimeout(() => setReady(true), 350);
      return () => window.clearTimeout(timer);
    }
  }, [hydrated]);

  if (!hydrated || !ready) return <LoadingSkeleton />;
  return user ? <MainApp /> : <Login />;
}

export default function Home() {
  return (
    <Provider store={store}>
      <App />
    </Provider>
  );
}
