import { IndicatorRecord, GoalRecord, PlanningRecord } from '../types';

const DATA_KEY = 'nqsp_data_v1';
const GOALS_KEY = 'nqsp_goals_v1';
const PLANNING_KEY = 'nqsp_planning_v1';

// --- RECORDS ---

export const loadRecords = (): IndicatorRecord[] => {
  try {
    const data = localStorage.getItem(DATA_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Failed to load data", error);
    return [];
  }
};

export const saveRecords = (records: IndicatorRecord[]) => {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(records));
  } catch (error) {
    console.error("Failed to save data", error);
  }
};

export const upsertRecord = (
  currentRecords: IndicatorRecord[],
  newRecord: IndicatorRecord
): IndicatorRecord[] => {
  const index = currentRecords.findIndex(r => r.id === newRecord.id);
  if (index >= 0) {
    const updated = [...currentRecords];
    updated[index] = newRecord;
    return updated;
  } else {
    return [...currentRecords, newRecord];
  }
};

export const generateRecordId = (sector: string, year: number, month: number, indicatorId: string) => {
  return `${sector}-${year}-${month}-${indicatorId}`;
};

// --- GOALS ---

export const loadGoals = (): GoalRecord[] => {
  try {
    const data = localStorage.getItem(GOALS_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Failed to load goals", error);
    return [];
  }
};

export const saveGoals = (goals: GoalRecord[]) => {
  try {
    localStorage.setItem(GOALS_KEY, JSON.stringify(goals));
  } catch (error) {
    console.error("Failed to save goals", error);
  }
};

export const upsertGoal = (
  currentGoals: GoalRecord[],
  newGoal: GoalRecord
): GoalRecord[] => {
  const index = currentGoals.findIndex(g => g.id === newGoal.id);
  if (index >= 0) {
    const updated = [...currentGoals];
    updated[index] = newGoal;
    return updated;
  } else {
    return [...currentGoals, newGoal];
  }
};

export const generateGoalId = (sector: string, year: number, indicatorId: string) => {
  return `${sector}-${year}-${indicatorId}`;
};

// --- PLANNING ---

export const loadPlanning = (): PlanningRecord[] => {
  try {
    const data = localStorage.getItem(PLANNING_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Failed to load planning", error);
    return [];
  }
};

export const savePlanning = (records: PlanningRecord[]) => {
  try {
    localStorage.setItem(PLANNING_KEY, JSON.stringify(records));
  } catch (error) {
    console.error("Failed to save planning", error);
  }
};

export const upsertPlanning = (
  currentRecords: PlanningRecord[],
  newRecord: PlanningRecord
): PlanningRecord[] => {
  // If responsible is empty, remove the record (cleanup)
  if (!newRecord.responsible || newRecord.responsible.trim() === '') {
    return currentRecords.filter(r => r.id !== newRecord.id);
  }

  const index = currentRecords.findIndex(r => r.id === newRecord.id);
  if (index >= 0) {
    const updated = [...currentRecords];
    updated[index] = newRecord;
    return updated;
  } else {
    return [...currentRecords, newRecord];
  }
};

export const generatePlanningId = (sector: string, year: number, month: number) => {
  return `${sector}-${year}-${month}`;
};