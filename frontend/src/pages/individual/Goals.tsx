import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../../lib/useAuth";
import type { UserProfile } from "../../lib/auth";
import { goalService, type Goal, type GoalInput, type Milestone } from "../../lib/api/services/goalService";
import { Target, Plus, CheckCircle2, Circle, Calendar, Trash2, X, Edit2, ChevronRight } from "lucide-react";

/** Goals saved in this browser by earlier versions of GLIDE. */
function readBrowserGoals(key: string): GoalInput[] {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function Goals() {
  const { profile, individualSession } = useAuth();
  const userProfile = profile as UserProfile;

  const accountId = individualSession.accountId;
  const queryClient = useQueryClient();
  const queryKey = ["goals", accountId];
  const goalsQuery = useQuery({ queryKey, queryFn: goalService.list, retry: false });
  const goals = goalsQuery.data ?? [];
  const refresh = () => queryClient.invalidateQueries({ queryKey });
  const createGoal = useMutation({ mutationFn: goalService.create, onSuccess: refresh });
  const updateGoal = useMutation({ mutationFn: goalService.update, onSuccess: refresh });
  const deleteGoal = useMutation({ mutationFn: goalService.remove, onSuccess: refresh });

  const browserKey = `glide_goals_${accountId}`;
  const [browserGoals, setBrowserGoals] = useState(() => readBrowserGoals(browserKey));
  const importGoals = useMutation({
    mutationFn: async () => {
      // Each goal leaves the browser only after the account has it, so a failure can be retried.
      for (let left = browserGoals; left.length > 0;) {
        const [{ title, description, targetDate, status, milestones }, ...rest] = left;
        await goalService.create({ title, description, targetDate, status, milestones });
        left = rest;
        localStorage.setItem(browserKey, JSON.stringify(left));
        setBrowserGoals(left);
      }
    },
    onSettled: refresh,
  });
  const error =
    goalsQuery.error ?? createGoal.error ?? updateGoal.error ?? deleteGoal.error ?? importGoals.error;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

  // Form State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [newMilestone, setNewMilestone] = useState("");

  const activeGoals = goals.filter((g) => g.status === "active");
  const completedGoals = goals.filter((g) => g.status === "completed");

  const handleOpenModal = (goal?: Goal) => {
    if (goal) {
      setEditingGoal(goal);
      setTitle(goal.title);
      setDescription(goal.description);
      setTargetDate(goal.targetDate);
      setMilestones(goal.milestones);
    } else {
      setEditingGoal(null);
      setTitle("");
      setDescription("");
      setTargetDate("");
      setMilestones([]);
    }
    setNewMilestone("");
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingGoal(null);
  };

  const handleAddMilestone = () => {
    if (!newMilestone.trim()) return;
    setMilestones([...milestones, { id: crypto.randomUUID(), title: newMilestone, completed: false }]);
    setNewMilestone("");
  };

  const handleRemoveMilestone = (id: string) => {
    setMilestones(milestones.filter((m) => m.id !== id));
  };

  const handleSaveGoal = () => {
    if (!title.trim() || !targetDate.trim()) return;
    const goal = {
      title,
      description,
      targetDate,
      status: editingGoal?.status ?? "active",
      milestones,
    } as const;
    // The form stays open if saving fails, so nothing typed is lost.
    if (editingGoal) updateGoal.mutate({ ...goal, id: editingGoal.id }, { onSuccess: handleCloseModal });
    else createGoal.mutate(goal, { onSuccess: handleCloseModal });
  };
  const isSaving = createGoal.isPending || updateGoal.isPending;

  const handleDeleteGoal = (id: string) => deleteGoal.mutate(id);

  const toggleGoalStatus = (goal: Goal) =>
    updateGoal.mutate({ ...goal, status: goal.status === "active" ? "completed" : "active" });

  const toggleMilestone = (goal: Goal, milestoneId: string) =>
    updateGoal.mutate({
      ...goal,
      milestones: goal.milestones.map((item) =>
        item.id === milestoneId ? { ...item, completed: !item.completed } : item,
      ),
    });

  const calculateProgress = (milestones: Milestone[]) => {
    if (milestones.length === 0) return 0;
    const completed = milestones.filter((m) => m.completed).length;
    return Math.round((completed / milestones.length) * 100);
  };

  return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto min-h-full relative">
      <header className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 text-primary mb-2"
          >
            <Target className="w-5 h-5" />
            <h2 className="font-semibold tracking-wide uppercase text-sm">Career Goals</h2>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl md:text-4xl font-bold tracking-tight"
          >
            Target Tracking
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-muted-foreground mt-2 max-w-2xl text-lg"
          >
            Manage your career milestones and track your progress towards{" "}
            {userProfile.targetCareer || "your target role"}.
          </motion.p>
        </div>
        <motion.button
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          onClick={() => handleOpenModal()}
          className="flex items-center justify-center gap-2 px-6 py-3 bg-primary text-primary-foreground font-semibold rounded-xl hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20"
        >
          <Plus className="w-5 h-5" />
          Add Goal
        </motion.button>
      </header>

      {error && (
        <p role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error.message}
        </p>
      )}
      {browserGoals.length > 0 && (
        <div className="mb-6 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm text-primary flex flex-wrap items-center justify-between gap-3">
          <span>
            {browserGoals.length} {browserGoals.length === 1 ? "goal is" : "goals are"} saved only in this
            browser.
          </span>
          <button
            onClick={() => importGoals.mutate()}
            disabled={importGoals.isPending}
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium disabled:opacity-60"
          >
            {importGoals.isPending ? "Moving…" : "Move to my account"}
          </button>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-card border border-border p-6 rounded-2xl flex flex-col">
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
            <Circle className="w-4 h-4 text-primary" /> Active Goals
          </h3>

          {activeGoals.length === 0 ? (
            <div className="text-muted-foreground text-sm flex flex-col items-center justify-center py-12 text-center flex-1">
              <Target className="w-12 h-12 text-muted-foreground/30 mb-3" />
              <p>{goalsQuery.isLoading ? "Loading your goals…" : "No active goals tracking yet."}</p>
              <p className="text-xs mt-1">Add a new goal to start tracking progress.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {activeGoals.map((goal) => {
                const progress = calculateProgress(goal.milestones);
                return (
                  <motion.div
                    key={goal.id}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="border border-border rounded-xl p-4 hover:border-primary/30 transition-colors"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex-1">
                        <h4 className="font-semibold text-lg">{goal.title}</h4>
                        <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{goal.description}</p>
                      </div>
                      <div className="flex gap-2 ml-4">
                        <button
                          onClick={() => handleOpenModal(goal)}
                          className="p-2 text-muted-foreground hover:text-primary transition-colors bg-secondary rounded-lg"
                          title="Edit Goal"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => toggleGoalStatus(goal)}
                          className="p-2 text-muted-foreground hover:text-green-500 transition-colors bg-secondary rounded-lg"
                          title="Mark Completed"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-4">
                      <Calendar className="w-3.5 h-3.5" />
                      Target: {new Date(goal.targetDate).toLocaleDateString()}
                    </div>

                    <div className="space-y-3">
                      <div className="flex justify-between text-xs font-medium">
                        <span>Progress</span>
                        <span>{progress}%</span>
                      </div>
                      <div className="h-2 bg-secondary rounded-full overflow-hidden">
                        <motion.div
                          className="h-full bg-primary"
                          initial={{ width: 0 }}
                          animate={{ width: `${progress}%` }}
                        />
                      </div>

                      {goal.milestones.length > 0 && (
                        <div className="mt-3 space-y-2 border-t border-border pt-3">
                          {goal.milestones.map((m) => (
                            <div
                              key={m.id}
                              className="flex items-center gap-2 text-sm group cursor-pointer"
                              onClick={() => toggleMilestone(goal, m.id)}
                            >
                              {m.completed ? (
                                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                              ) : (
                                <Circle className="w-4 h-4 text-muted-foreground group-hover:text-primary shrink-0" />
                              )}
                              <span className={m.completed ? "text-muted-foreground line-through" : ""}>
                                {m.title}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-card border border-border p-6 rounded-2xl flex flex-col">
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-500" /> Completed Goals
          </h3>

          {completedGoals.length === 0 ? (
            <div className="text-muted-foreground text-sm flex flex-col items-center justify-center py-12 text-center flex-1 opacity-60">
              <p>No completed goals.</p>
            </div>
          ) : (
            <div className="space-y-4 opacity-70">
              {completedGoals.map((goal) => (
                <motion.div
                  key={goal.id}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="border border-border rounded-xl p-4 bg-muted/30"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <h4 className="font-semibold text-lg line-through text-muted-foreground">
                        {goal.title}
                      </h4>
                    </div>
                    <div className="flex gap-2 ml-4">
                      <button
                        onClick={() => toggleGoalStatus(goal)}
                        className="p-2 text-primary hover:text-primary/80 transition-colors bg-background rounded-lg"
                        title="Mark Active"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteGoal(goal.id)}
                        className="p-2 text-destructive hover:bg-destructive/10 transition-colors bg-background rounded-lg"
                        title="Delete Goal"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="text-sm text-muted-foreground line-clamp-1">{goal.description}</div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-card border border-border p-6 rounded-2xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold">{editingGoal ? "Edit Goal" : "Create New Goal"}</h3>
                <button
                  onClick={handleCloseModal}
                  className="p-2 hover:bg-secondary rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5">Goal Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Obtain AWS Solutions Architect"
                    className="w-full p-3 bg-secondary border-none rounded-xl focus:ring-2 focus:ring-primary outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1.5">Description (Optional)</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Why is this goal important?"
                    rows={3}
                    className="w-full p-3 bg-secondary border-none rounded-xl focus:ring-2 focus:ring-primary outline-none resize-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1.5">Target Date</label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full p-3 bg-secondary border-none rounded-xl focus:ring-2 focus:ring-primary outline-none"
                  />
                </div>

                <div className="pt-2">
                  <label className="block text-sm font-medium mb-2">Milestones</label>
                  <div className="space-y-2 mb-3">
                    {milestones.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between p-2.5 bg-secondary rounded-lg"
                      >
                        <span className="text-sm">{m.title}</span>
                        <button
                          onClick={() => handleRemoveMilestone(m.id)}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newMilestone}
                      onChange={(e) => setNewMilestone(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleAddMilestone()}
                      placeholder="Add a milestone step"
                      className="flex-1 p-2.5 text-sm bg-secondary border-none rounded-lg focus:ring-2 focus:ring-primary outline-none"
                    />
                    <button
                      onClick={handleAddMilestone}
                      className="px-4 bg-primary/10 text-primary hover:bg-primary/20 rounded-lg text-sm font-medium transition-colors"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex justify-end gap-3">
                <button
                  onClick={handleCloseModal}
                  className="px-5 py-2.5 font-medium hover:bg-secondary rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveGoal}
                  disabled={!title.trim() || !targetDate.trim() || isSaving}
                  className="px-5 py-2.5 bg-primary text-primary-foreground font-medium rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Save Goal
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
