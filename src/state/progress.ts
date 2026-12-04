import { DEFAULT_LINKED_QUEUE_CONFIG, validateLinkedQueueConfig, type LinkedQueueConfig } from '../domain/linkedQueueConfig'
import { DEFAULT_LINKED_STACK_CONFIG, validateLinkedStackConfig, type LinkedStackConfig } from '../domain/linkedStackConfig'
import { DEFAULT_LIST_REVERSE_CONFIG, validateListReverseConfig, type ListReverseConfig } from '../domain/listReverseConfig'
import { DEFAULT_LIST_REMOVAL_CONFIG, validateListRemovalConfig, type ListRemovalConfig } from '../domain/listRemovalConfig'
import { DEFAULT_TAIL_INSERT_CONFIG, validateTailInsertConfig, type TailInsertConfig } from '../domain/tailInsertConfig'
import { DEFAULT_LINKED_LIST_CONFIG, validateLinkedListConfig, type LinkedListConfig } from '../domain/linkedListConfig'
import { DEFAULT_SORTED_RECORDS_CONFIG, validateSortedRecordsConfig, type SortedRecordsConfig } from '../domain/sortedRecordsConfig'
import { DEFAULT_RECORD_ERASE_CONFIG, validateRecordEraseConfig, type RecordEraseConfig } from '../domain/recordEraseConfig'
import { DEFAULT_DYNAMIC_RECORDS_CONFIG, validateDynamicRecordsConfig, type DynamicRecordsConfig } from '../domain/dynamicRecordsConfig'
import { DEFAULT_SCORE_RANGE_CONFIG, validateScoreRangeConfig, type ScoreRangeConfig } from '../domain/scoreRangeConfig'
import {
  DEFAULT_GRADEBOOK_CONFIG,
  validateGradebookConfig,
  type GradebookConfig,
} from '../domain/gradebookProjectConfig'
import {
  DEFAULT_RECORD_FILE_CONFIG,
  validateRecordFileConfig,
  type RecordFileConfig,
} from '../domain/recordFileConfig'
import {
  DEFAULT_SCORE_FILE_CONFIG,
  validateScoreFileConfig,
  type ScoreFileConfig,
} from '../domain/scoreFileConfig'
import {
  DEFAULT_INTEGER_PARSING_CONFIG,
  validateIntegerParsingConfig,
  type IntegerParsingConfig,
} from '../domain/integerParsingConfig'
import {
  DEFAULT_FILE_CHARACTER_CONFIG,
  validateFileCharacterConfig,
  type FileCharacterConfig,
} from '../domain/fileCharactersConfig'
import {
  DEFAULT_FILE_READING_CONFIG,
  validateFileReadingConfig,
  type FileReadingConfig,
} from '../domain/fileReadingConfig'
import {
  DEFAULT_MEMORY_OWNERSHIP_CONFIG,
  validateMemoryOwnershipConfig,
  type MemoryOwnershipConfig,
} from '../domain/memoryOwnershipConfig'
import {
  DEFAULT_REALLOCATION_CONFIG,
  validateReallocationConfig,
  type ReallocationConfig,
} from '../domain/reallocationConfig'
import {
  DEFAULT_ALLOCATION_CONFIG,
  validateAllocationConfig,
  type AllocationConfig,
} from '../domain/allocationConfig'
import {
  DEFAULT_STRUCTURE_FUNCTION_CONFIG,
  validateStructureFunctionConfig,
  type StructureFunctionConfig,
} from '../domain/structureFunctionsConfig'
import {
  DEFAULT_STRUCTURE_POINTER_CONFIG,
  validateStructurePointerConfig,
  type StructurePointerConfig,
} from '../domain/structurePointersConfig'
import {
  DEFAULT_STRUCTURE_ARRAY_CONFIG,
  validateStructureArrayConfig,
  type StructureArrayConfig,
} from '../domain/structureArraysConfig'
import {
  DEFAULT_STRUCTURE_CONFIG,
  validateStructureConfig,
  type StructureConfig,
} from '../domain/structuresConfig'
import {
  DEFAULT_CONST_POINTER_CONFIG,
  validateConstPointerConfig,
  type ConstPointerConfig,
} from '../domain/constPointersConfig'
import {
  DEFAULT_STRING_COMPARISON_CONFIG,
  validateStringComparisonConfig,
  type StringComparisonConfig,
} from '../domain/stringComparisonConfig'
import {
  DEFAULT_ARRAY_PARAMETER_CONFIG,
  validateArrayParameterConfig,
  type ArrayParameterConfig,
} from '../domain/arrayParametersConfig'
import {
  DEFAULT_STRING_COPY_CONFIG,
  validateStringCopyConfig,
  type StringCopyConfig,
} from '../domain/stringCopyConfig'
import {
  DEFAULT_BUBBLE_SORT_CONFIG,
  validateBubbleSortConfig,
  type BubbleSortConfig,
} from '../domain/bubbleSortConfig'
import {
  DEFAULT_INSERTION_SORT_CONFIG,
  validateInsertionSortConfig,
  type InsertionSortConfig,
} from '../domain/insertionSortConfig'
import {
  DEFAULT_SELECTION_SORT_CONFIG,
  validateSelectionSortConfig,
  type SelectionSortConfig,
} from '../domain/selectionSortConfig'
import {
  DEFAULT_BINARY_SEARCH_CONFIG,
  validateBinarySearchConfig,
  type BinarySearchConfig,
} from '../domain/binarySearchConfig'
import { DEFAULT_SEARCH_CONFIG, validateSearchConfig, type SearchConfig } from '../domain/searchConfig'
import { DEFAULT_MATRIX_CONFIG, validateMatrixConfig, type MatrixConfig } from '../domain/matricesConfig'
import { DEFAULT_RECURSION_CONFIG, validateRecursionConfig, type RecursionConfig } from '../domain/recursionConfig'
import { DEFAULT_SWITCH_CONFIG, validateSwitchConfig, type SwitchConfig } from '../domain/switchBranchingConfig'
import { COMPARATORS, DEFAULT_LOOP_CONFIG, type LoopConfig } from '../domain/types'
import { DEFAULT_ARRAY_CONFIG, validateArrayConfig, type ArrayConfig } from '../domain/arraysConfig'
import { DEFAULT_POINTER_CONFIG, validatePointerConfig, type PointerConfig } from '../domain/pointersConfig'
import { DEFAULT_SWAP_CONFIG, validateSwapConfig, type SwapConfig } from '../domain/swapConfig'
import { DEFAULT_TRAVERSAL_CONFIG, validateTraversalConfig, type TraversalConfig } from '../domain/traversalConfig'
import {
  DEFAULT_STRING_POINTER_CONFIG,
  validateStringPointerConfig,
  type StringPointerConfig,
} from '../domain/stringPointersConfig'
import { DEFAULT_WHILE_CONFIG, validateWhileConfig, type WhileConfig } from '../domain/whileLoopsConfig'
import {
  DEFAULT_LOOP_CONTROL_CONFIG,
  validateLoopControlConfig,
  type LoopControlConfig,
} from '../domain/loopControlConfig'
import {
  CONDITIONAL_LIMITS,
  CONDITIONAL_LOGICAL_OPERATORS,
  DEFAULT_CONDITIONAL_CONFIG,
  type ConditionalConfig,
} from '../domain/conditionalsConfig'
import { DEFAULT_FUNCTION_CONFIG, FUNCTION_LIMITS, type FunctionConfig } from '../domain/functionsConfig'
import { validateLoopConfig } from '../domain/loopConfig'
import {
  LESSONS,
  getLessonById,
  isLessonAvailable,
  isLessonId,
} from '../data/lessons'
import type {
  LessonDefinition,
  LessonId,
  LessonProgressStatus,
} from '../data/lessons'
import { CHALLENGE_IDS } from '../data/challengeIds'
import type { ChallengeId } from '../data/challenges'

export const PROGRESS_VERSION = 2 as const
export const PROGRESS_STORAGE_KEY =
  'woizhicheng-c-programming:learning-progress:v2'
export const LEGACY_PROGRESS_STORAGE_KEY =
  'woizhicheng-c-programming:learning-progress:v1'

export type JsonPrimitive = string | number | boolean | null
export type JsonValue = JsonPrimitive | JsonObject | JsonValue[]
export interface JsonObject {
  [key: string]: JsonValue
}

export type VariableValueType = 'int' | 'double'
export type VariableOperator = '+' | '-' | '*' | '/' | '%'

export interface VariableBasicsSavedState extends JsonObject {
  valueType: VariableValueType
  x: number
  y: number
  operator: VariableOperator
}

export interface ConditionalSavedState extends JsonObject {
  score: number
  attendance: number
  logicalOperator: ConditionalConfig['logicalOperator']
}

export interface FunctionSavedState extends JsonObject {
  x: FunctionConfig['x']
  y: FunctionConfig['y']
}

export interface ArraySavedState extends JsonObject {
  index: ArrayConfig['index']
  newValue: ArrayConfig['newValue']
}

export interface PointerSavedState extends JsonObject {
  x: PointerConfig['x']
  y: PointerConfig['y']
  newValue: PointerConfig['newValue']
  target: PointerConfig['target']
}

export interface SwapSavedState extends JsonObject {
  x: SwapConfig['x']
  y: SwapConfig['y']
  mode: SwapConfig['mode']
}

export interface TraversalSavedState extends JsonObject {
  count: TraversalConfig['count']
  mode: TraversalConfig['mode']
}

export interface StringPointerSavedState extends JsonObject {
  sample: StringPointerConfig['sample']
  stopAt: StringPointerConfig['stopAt']
}

export interface WhileSavedState extends JsonObject {
  mode: WhileConfig['mode']
  start: WhileConfig['start']
  end: WhileConfig['end']
  comparator: WhileConfig['comparator']
  step: WhileConfig['step']
}

export interface LoopControlSavedState extends JsonObject {
  mode: LoopControlConfig['mode']
  end: LoopControlConfig['end']
  trigger: LoopControlConfig['trigger']
}

export interface LessonProgress {
  guidedRunCompleted: boolean
  completedChallengeIds: string[]
  savedState: JsonObject | null
}

export interface ProgressV2 {
  version: typeof PROGRESS_VERSION
  lessons: Partial<Record<LessonId, LessonProgress>>
  lastVisitedLessonId: LessonId | null
}

/** The shape saved by the original for-loop-only release. */
export interface ProgressV1 {
  version: 1
  guidedRunCompleted: boolean
  completedChallengeIds: ChallengeId[]
  lastConfig: LoopConfig
}

export interface CourseProgressSummary {
  completedLessons: number
  totalLessons: number
  completedChallenges: number
  totalChallenges: number
  percentage: number
}

export interface ProgressStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

const variableOperators: readonly VariableOperator[] = ['+', '-', '*', '/', '%']
const loopChallengeIdSet = new Set<string>(CHALLENGE_IDS)

export const DEFAULT_VARIABLE_BASICS_STATE: Readonly<VariableBasicsSavedState> = {
  valueType: 'int',
  x: 5,
  y: 2,
  operator: '+',
}

export const DEFAULT_CONDITIONAL_STATE: Readonly<ConditionalSavedState> = {
  ...DEFAULT_CONDITIONAL_CONFIG,
}

export const DEFAULT_FUNCTION_STATE: Readonly<FunctionSavedState> = {
  ...DEFAULT_FUNCTION_CONFIG,
}

export const DEFAULT_ARRAY_STATE: Readonly<ArraySavedState> = {
  ...DEFAULT_ARRAY_CONFIG,
}

export const DEFAULT_POINTER_STATE: Readonly<PointerSavedState> = {
  ...DEFAULT_POINTER_CONFIG,
}

export const DEFAULT_SWAP_STATE: Readonly<SwapSavedState> = {
  ...DEFAULT_SWAP_CONFIG,
}

export const DEFAULT_TRAVERSAL_STATE: Readonly<TraversalSavedState> = {
  ...DEFAULT_TRAVERSAL_CONFIG,
}

export const DEFAULT_STRING_POINTER_STATE: Readonly<StringPointerSavedState> = {
  ...DEFAULT_STRING_POINTER_CONFIG,
}

export const DEFAULT_WHILE_STATE: Readonly<WhileSavedState> = {
  ...DEFAULT_WHILE_CONFIG,
}

export const DEFAULT_LOOP_CONTROL_STATE: Readonly<LoopControlSavedState> = {
  ...DEFAULT_LOOP_CONTROL_CONFIG,
}

export function createDefaultProgress(): ProgressV2 {
  return {
    version: PROGRESS_VERSION,
    lessons: {},
    lastVisitedLessonId: null,
  }
}

export function createDefaultLessonProgress(id: LessonId): LessonProgress {
  return {
    guidedRunCompleted: false,
    completedChallengeIds: [],
    savedState: createDefaultSavedState(id),
  }
}

export function createDefaultSavedState(id: LessonId): JsonObject | null {
  if (id === 'variables-basics') return { ...DEFAULT_VARIABLE_BASICS_STATE }
  if (id === 'conditionals-if-else') return { ...DEFAULT_CONDITIONAL_STATE }
  if (id === 'conditionals-switch') return { ...DEFAULT_SWITCH_CONFIG }
  if (id === 'loops-for') return { ...DEFAULT_LOOP_CONFIG }
  if (id === 'loops-while-do-while') return { ...DEFAULT_WHILE_STATE }
  if (id === 'loops-break-continue') return { ...DEFAULT_LOOP_CONTROL_STATE }
  if (id === 'functions-basics') return { ...DEFAULT_FUNCTION_STATE }
  if (id === 'functions-recursion') return { ...DEFAULT_RECURSION_CONFIG }
  if (id === 'arrays-basics') return { ...DEFAULT_ARRAY_STATE }
  if (id === 'arrays-matrices') return { ...DEFAULT_MATRIX_CONFIG }
  if (id === 'arrays-search') return { ...DEFAULT_SEARCH_CONFIG }
  if (id === 'arrays-binary-search') return { ...DEFAULT_BINARY_SEARCH_CONFIG }
  if (id === 'arrays-selection-sort') return { ...DEFAULT_SELECTION_SORT_CONFIG }
  if (id === 'arrays-insertion-sort') return { ...DEFAULT_INSERTION_SORT_CONFIG }
  if (id === 'arrays-bubble-sort') return { ...DEFAULT_BUBBLE_SORT_CONFIG }
  if (id === 'arrays-string-copy') return { ...DEFAULT_STRING_COPY_CONFIG }
  if (id === 'arrays-string-comparison') return { ...DEFAULT_STRING_COMPARISON_CONFIG }
  if (id === 'pointers-basics') return { ...DEFAULT_POINTER_STATE }
  if (id === 'pointers-swap') return { ...DEFAULT_SWAP_STATE }
  if (id === 'pointers-traversal') return { ...DEFAULT_TRAVERSAL_STATE }
  if (id === 'pointers-strings') return { ...DEFAULT_STRING_POINTER_STATE }
  if (id === 'pointers-array-parameters') return { ...DEFAULT_ARRAY_PARAMETER_CONFIG }
  if (id === 'pointers-const') return { ...DEFAULT_CONST_POINTER_CONFIG }
  if (id === 'structures-basics') return { ...DEFAULT_STRUCTURE_CONFIG }
  if (id === 'structures-arrays') return { ...DEFAULT_STRUCTURE_ARRAY_CONFIG }
  if (id === 'structures-pointers') return { ...DEFAULT_STRUCTURE_POINTER_CONFIG }
  if (id === 'structures-functions') return { ...DEFAULT_STRUCTURE_FUNCTION_CONFIG }
  if (id === 'memory-allocation') return { ...DEFAULT_ALLOCATION_CONFIG }
  if (id === 'memory-reallocation') return { ...DEFAULT_REALLOCATION_CONFIG }
  if (id === 'memory-ownership') return { ...DEFAULT_MEMORY_OWNERSHIP_CONFIG }
  if (id === 'files-reading') return { ...DEFAULT_FILE_READING_CONFIG }
  if (id === 'files-characters') return { ...DEFAULT_FILE_CHARACTER_CONFIG }
  if (id === 'files-integer-parsing') return { ...DEFAULT_INTEGER_PARSING_CONFIG }
  if (id === 'files-score-statistics') return { ...DEFAULT_SCORE_FILE_CONFIG }
  if (id === 'files-record-filter') return { ...DEFAULT_RECORD_FILE_CONFIG }
  if (id === 'projects-gradebook') return { ...DEFAULT_GRADEBOOK_CONFIG }
  if (id === 'queues-linked') return { ...DEFAULT_LINKED_QUEUE_CONFIG }
  if (id === 'stacks-linked') return { ...DEFAULT_LINKED_STACK_CONFIG }
  if (id === 'linked-lists-reverse') return { ...DEFAULT_LIST_REVERSE_CONFIG }
  if (id === 'linked-lists-removal') return { ...DEFAULT_LIST_REMOVAL_CONFIG }
  if (id === 'linked-lists-tail-insert') return { ...DEFAULT_TAIL_INSERT_CONFIG }
  if (id === 'linked-lists-traversal') return { ...DEFAULT_LINKED_LIST_CONFIG }
  if (id === 'projects-sorted-records') return { ...DEFAULT_SORTED_RECORDS_CONFIG }
  if (id === 'projects-record-erase') return { ...DEFAULT_RECORD_ERASE_CONFIG }
  if (id === 'projects-dynamic-records') return { ...DEFAULT_DYNAMIC_RECORDS_CONFIG }
  if (id === 'projects-score-range') return { ...DEFAULT_SCORE_RANGE_CONFIG }
  return null
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isLoopConfig(value: unknown): value is LoopConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false

  const config = value as Record<string, unknown>
  return (
    isFiniteNumber(config.start) &&
    isFiniteNumber(config.end) &&
    typeof config.comparator === 'string' &&
    COMPARATORS.includes(config.comparator as (typeof COMPARATORS)[number]) &&
    isFiniteNumber(config.step) &&
    validateLoopConfig(config as unknown as LoopConfig).length === 0
  )
}

function isHalfStep(value: number): boolean {
  return Number.isInteger(value * 2)
}

export function isVariableBasicsSavedState(
  value: unknown,
): value is VariableBasicsSavedState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false

  const state = value as Record<string, unknown>
  if (
    state.valueType !== 'int' &&
    state.valueType !== 'double'
  ) return false

  if (
    !isFiniteNumber(state.x) ||
    !isFiniteNumber(state.y) ||
    state.x < -20 ||
    state.x > 20 ||
    state.y < -20 ||
    state.y > 20 ||
    !isHalfStep(state.x) ||
    !isHalfStep(state.y) ||
    typeof state.operator !== 'string' ||
    !variableOperators.includes(state.operator as VariableOperator)
  ) return false

  return state.valueType !== 'int' ||
    (Number.isInteger(state.x) && Number.isInteger(state.y))
}

export function isConditionalSavedState(
  value: unknown,
): value is ConditionalSavedState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false

  const state = value as Record<string, unknown>
  return (
    isFiniteNumber(state.score) &&
    Number.isInteger(state.score) &&
    state.score >= CONDITIONAL_LIMITS.score.min &&
    state.score <= CONDITIONAL_LIMITS.score.max &&
    isFiniteNumber(state.attendance) &&
    Number.isInteger(state.attendance) &&
    state.attendance >= CONDITIONAL_LIMITS.attendance.min &&
    state.attendance <= CONDITIONAL_LIMITS.attendance.max &&
    typeof state.logicalOperator === 'string' &&
    CONDITIONAL_LOGICAL_OPERATORS.includes(
      state.logicalOperator as ConditionalConfig['logicalOperator'],
    )
  )
}

export function isFunctionSavedState(
  value: unknown,
): value is FunctionSavedState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false

  const state = value as Record<string, unknown>
  return (
    isFiniteNumber(state.x) &&
    Number.isInteger(state.x) &&
    state.x >= FUNCTION_LIMITS.x.min &&
    state.x <= FUNCTION_LIMITS.x.max &&
    isFiniteNumber(state.y) &&
    Number.isInteger(state.y) &&
    state.y >= FUNCTION_LIMITS.y.min &&
    state.y <= FUNCTION_LIMITS.y.max
  )
}

export function isArraySavedState(
  value: unknown,
): value is ArraySavedState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false

  const state = value as Record<string, unknown>
  if (!isFiniteNumber(state.index) || !isFiniteNumber(state.newValue)) {
    return false
  }

  return validateArrayConfig({
    index: state.index,
    newValue: state.newValue,
  }).length === 0
}

export function isPointerSavedState(value: unknown): value is PointerSavedState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false

  const state = value as Record<string, unknown>
  if (
    !isFiniteNumber(state.x)
    || !isFiniteNumber(state.y)
    || !isFiniteNumber(state.newValue)
    || (state.target !== 'x' && state.target !== 'y' && state.target !== 'null')
  ) return false

  return validatePointerConfig({
    x: state.x,
    y: state.y,
    newValue: state.newValue,
    target: state.target,
  }).length === 0
}

export function isSwapSavedState(value: unknown): value is SwapSavedState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const state = value as Record<string, unknown>
  if (
    !isFiniteNumber(state.x)
    || !isFiniteNumber(state.y)
    || (state.mode !== 'value' && state.mode !== 'pointer')
  ) return false

  return validateSwapConfig({ x: state.x, y: state.y, mode: state.mode }).length === 0
}

export function isTraversalSavedState(value: unknown): value is TraversalSavedState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const state = value as Record<string, unknown>
  if (
    !isFiniteNumber(state.count)
    || (state.mode !== 'index' && state.mode !== 'pointer')
  ) return false

  return validateTraversalConfig({ count: state.count, mode: state.mode }).length === 0
}

export function isStringPointerSavedState(value: unknown): value is StringPointerSavedState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const state = value as Record<string, unknown>
  if (
    (state.sample !== 'word' && state.sample !== 'digit-zero' && state.sample !== 'embedded-nul')
    || (state.stopAt !== 'nul' && state.stopAt !== 'digit-zero')
  ) return false

  return validateStringPointerConfig({ sample: state.sample, stopAt: state.stopAt }).length === 0
}

export function isWhileSavedState(value: unknown): value is WhileSavedState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const state = value as Record<string, unknown>
  if (
    !isFiniteNumber(state.start)
    || !isFiniteNumber(state.end)
    || !isFiniteNumber(state.step)
    || (state.mode !== 'while' && state.mode !== 'do-while')
    || typeof state.comparator !== 'string'
    || !COMPARATORS.includes(state.comparator as WhileConfig['comparator'])
  ) return false

  return validateWhileConfig({
    mode: state.mode,
    start: state.start,
    end: state.end,
    comparator: state.comparator as WhileConfig['comparator'],
    step: state.step,
  }).length === 0
}

export function isLoopControlSavedState(value: unknown): value is LoopControlSavedState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const state = value as Record<string, unknown>
  if (
    !isFiniteNumber(state.end)
    || !isFiniteNumber(state.trigger)
    || (state.mode !== 'break' && state.mode !== 'continue')
  ) return false

  return validateLoopControlConfig({
    mode: state.mode,
    end: state.end,
    trigger: state.trigger,
  }).length === 0
}

export function isSwitchSavedState(value: unknown): value is JsonObject & SwitchConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const config = value as SwitchConfig
  return validateSwitchConfig(config).length === 0
}

export function isRecursionSavedState(value: unknown): value is JsonObject & RecursionConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateRecursionConfig(value as RecursionConfig).length === 0
}

export function isMatrixSavedState(value: unknown): value is JsonObject & MatrixConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateMatrixConfig(value as MatrixConfig).length === 0
}

export function isSearchSavedState(value: unknown): value is JsonObject & SearchConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateSearchConfig(value as SearchConfig).length === 0
}

export function isBinarySearchSavedState(value: unknown): value is JsonObject & BinarySearchConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateBinarySearchConfig(value as BinarySearchConfig).length === 0
}

export function isSelectionSortSavedState(value: unknown): value is JsonObject & SelectionSortConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateSelectionSortConfig(value as SelectionSortConfig).length === 0
}

export function isLinkedQueueSavedState(value: unknown): value is JsonObject & LinkedQueueConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateLinkedQueueConfig(value as LinkedQueueConfig).length === 0
}

export function isLinkedStackSavedState(value: unknown): value is JsonObject & LinkedStackConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateLinkedStackConfig(value as LinkedStackConfig).length === 0
}

export function isListReverseSavedState(value: unknown): value is JsonObject & ListReverseConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateListReverseConfig(value as ListReverseConfig).length === 0
}

export function isListRemovalSavedState(value: unknown): value is JsonObject & ListRemovalConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateListRemovalConfig(value as ListRemovalConfig).length === 0
}

export function isTailInsertSavedState(value: unknown): value is JsonObject & TailInsertConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateTailInsertConfig(value as TailInsertConfig).length === 0
}

export function isLinkedListSavedState(value: unknown): value is JsonObject & LinkedListConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateLinkedListConfig(value as LinkedListConfig).length === 0
}

export function isSortedRecordsSavedState(value: unknown): value is JsonObject & SortedRecordsConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateSortedRecordsConfig(value as SortedRecordsConfig).length === 0
}

export function isRecordEraseSavedState(value: unknown): value is JsonObject & RecordEraseConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateRecordEraseConfig(value as RecordEraseConfig).length === 0
}

export function isDynamicRecordsSavedState(value: unknown): value is JsonObject & DynamicRecordsConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateDynamicRecordsConfig(value as DynamicRecordsConfig).length === 0
}

export function isScoreRangeSavedState(value: unknown): value is JsonObject & ScoreRangeConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateScoreRangeConfig(value as ScoreRangeConfig).length === 0
}

export function isGradebookSavedState(value: unknown): value is JsonObject & GradebookConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateGradebookConfig(value as GradebookConfig).length === 0
}

export function isRecordFileSavedState(value: unknown): value is JsonObject & RecordFileConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateRecordFileConfig(value as RecordFileConfig).length === 0
}

export function isScoreFileSavedState(value: unknown): value is JsonObject & ScoreFileConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateScoreFileConfig(value as ScoreFileConfig).length === 0
}

export function isIntegerParsingSavedState(value: unknown): value is JsonObject & IntegerParsingConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateIntegerParsingConfig(value as IntegerParsingConfig).length === 0
}

export function isFileCharacterSavedState(value: unknown): value is JsonObject & FileCharacterConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateFileCharacterConfig(value as FileCharacterConfig).length === 0
}

export function isFileReadingSavedState(value: unknown): value is JsonObject & FileReadingConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateFileReadingConfig(value as FileReadingConfig).length === 0
}

export function isMemoryOwnershipSavedState(value: unknown): value is JsonObject & MemoryOwnershipConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateMemoryOwnershipConfig(value as MemoryOwnershipConfig).length === 0
}

export function isReallocationSavedState(value: unknown): value is JsonObject & ReallocationConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateReallocationConfig(value as ReallocationConfig).length === 0
}

export function isAllocationSavedState(value: unknown): value is JsonObject & AllocationConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateAllocationConfig(value as AllocationConfig).length === 0
}

export function isStructureFunctionSavedState(value: unknown): value is JsonObject & StructureFunctionConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateStructureFunctionConfig(value as StructureFunctionConfig).length === 0
}

export function isStructurePointerSavedState(value: unknown): value is JsonObject & StructurePointerConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateStructurePointerConfig(value as StructurePointerConfig).length === 0
}

export function isStructureArraySavedState(value: unknown): value is JsonObject & StructureArrayConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateStructureArrayConfig(value as StructureArrayConfig).length === 0
}

export function isStructureSavedState(value: unknown): value is JsonObject & StructureConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateStructureConfig(value as StructureConfig).length === 0
}

export function isConstPointerSavedState(value: unknown): value is JsonObject & ConstPointerConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateConstPointerConfig(value as ConstPointerConfig).length === 0
}

export function isStringComparisonSavedState(value: unknown): value is JsonObject & StringComparisonConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateStringComparisonConfig(value as StringComparisonConfig).length === 0
}

export function isArrayParameterSavedState(value: unknown): value is JsonObject & ArrayParameterConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateArrayParameterConfig(value as ArrayParameterConfig).length === 0
}

export function isStringCopySavedState(value: unknown): value is JsonObject & StringCopyConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateStringCopyConfig(value as StringCopyConfig).length === 0
}

export function isBubbleSortSavedState(value: unknown): value is JsonObject & BubbleSortConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateBubbleSortConfig(value as BubbleSortConfig).length === 0
}

export function isInsertionSortSavedState(value: unknown): value is JsonObject & InsertionSortConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return validateInsertionSortConfig(value as InsertionSortConfig).length === 0
}

export function isSavedStateForLesson(
  id: LessonId,
  value: unknown,
): value is JsonObject | null {
  if (id === 'variables-basics') return isVariableBasicsSavedState(value)
  if (id === 'conditionals-if-else') return isConditionalSavedState(value)
  if (id === 'conditionals-switch') return isSwitchSavedState(value)
  if (id === 'loops-for') return isLoopConfig(value)
  if (id === 'loops-while-do-while') return isWhileSavedState(value)
  if (id === 'loops-break-continue') return isLoopControlSavedState(value)
  if (id === 'functions-basics') return isFunctionSavedState(value)
  if (id === 'functions-recursion') return isRecursionSavedState(value)
  if (id === 'arrays-basics') return isArraySavedState(value)
  if (id === 'arrays-matrices') return isMatrixSavedState(value)
  if (id === 'arrays-search') return isSearchSavedState(value)
  if (id === 'arrays-binary-search') return isBinarySearchSavedState(value)
  if (id === 'arrays-selection-sort') return isSelectionSortSavedState(value)
  if (id === 'arrays-insertion-sort') return isInsertionSortSavedState(value)
  if (id === 'arrays-bubble-sort') return isBubbleSortSavedState(value)
  if (id === 'arrays-string-copy') return isStringCopySavedState(value)
  if (id === 'arrays-string-comparison') return isStringComparisonSavedState(value)
  if (id === 'pointers-basics') return isPointerSavedState(value)
  if (id === 'pointers-swap') return isSwapSavedState(value)
  if (id === 'pointers-traversal') return isTraversalSavedState(value)
  if (id === 'pointers-strings') return isStringPointerSavedState(value)
  if (id === 'pointers-array-parameters') return isArrayParameterSavedState(value)
  if (id === 'pointers-const') return isConstPointerSavedState(value)
  if (id === 'structures-basics') return isStructureSavedState(value)
  if (id === 'structures-arrays') return isStructureArraySavedState(value)
  if (id === 'structures-pointers') return isStructurePointerSavedState(value)
  if (id === 'structures-functions') return isStructureFunctionSavedState(value)
  if (id === 'memory-allocation') return isAllocationSavedState(value)
  if (id === 'memory-reallocation') return isReallocationSavedState(value)
  if (id === 'memory-ownership') return isMemoryOwnershipSavedState(value)
  if (id === 'files-reading') return isFileReadingSavedState(value)
  if (id === 'files-characters') return isFileCharacterSavedState(value)
  if (id === 'files-integer-parsing') return isIntegerParsingSavedState(value)
  if (id === 'files-score-statistics') return isScoreFileSavedState(value)
  if (id === 'files-record-filter') return isRecordFileSavedState(value)
  if (id === 'projects-gradebook') return isGradebookSavedState(value)
  if (id === 'queues-linked') return isLinkedQueueSavedState(value)
  if (id === 'stacks-linked') return isLinkedStackSavedState(value)
  if (id === 'linked-lists-reverse') return isListReverseSavedState(value)
  if (id === 'linked-lists-removal') return isListRemovalSavedState(value)
  if (id === 'linked-lists-tail-insert') return isTailInsertSavedState(value)
  if (id === 'linked-lists-traversal') return isLinkedListSavedState(value)
  if (id === 'projects-sorted-records') return isSortedRecordsSavedState(value)
  if (id === 'projects-record-erase') return isRecordEraseSavedState(value)
  if (id === 'projects-dynamic-records') return isDynamicRecordsSavedState(value)
  if (id === 'projects-score-range') return isScoreRangeSavedState(value)
  return value === null
}

function cloneJsonObject(value: JsonObject): JsonObject {
  return JSON.parse(JSON.stringify(value)) as JsonObject
}

function cloneLessonProgress(progress: LessonProgress): LessonProgress {
  return {
    guidedRunCompleted: progress.guidedRunCompleted,
    completedChallengeIds: [...progress.completedChallengeIds],
    savedState: progress.savedState === null
      ? null
      : cloneJsonObject(progress.savedState),
  }
}

export function cloneProgress(progress: ProgressV2): ProgressV2 {
  const lessons: ProgressV2['lessons'] = {}
  for (const id of Object.keys(progress.lessons) as LessonId[]) {
    const lessonProgress = progress.lessons[id]
    if (lessonProgress) lessons[id] = cloneLessonProgress(lessonProgress)
  }
  return {
    version: PROGRESS_VERSION,
    lessons,
    lastVisitedLessonId: progress.lastVisitedLessonId,
  }
}

function hasValidChallengeIds(
  lesson: LessonDefinition,
  ids: unknown,
): ids is string[] {
  if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string')) {
    return false
  }
  const allowed = new Set(lesson.requiredChallengeIds)
  return (
    new Set(ids).size === ids.length && ids.every((id) => allowed.has(id))
  )
}

function isLessonProgressFor(
  id: LessonId,
  value: unknown,
): value is LessonProgress {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const lesson = getLessonById(id)
  if (!lesson) return false

  const progress = value as Record<string, unknown>
  return (
    typeof progress.guidedRunCompleted === 'boolean' &&
    hasValidChallengeIds(lesson, progress.completedChallengeIds) &&
    isSavedStateForLesson(id, progress.savedState)
  )
}

export function isProgressV1(value: unknown): value is ProgressV1 {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const progress = value as Record<string, unknown>
  return (
    progress.version === 1 &&
    typeof progress.guidedRunCompleted === 'boolean' &&
    Array.isArray(progress.completedChallengeIds) &&
    progress.completedChallengeIds.every(
      (id) => typeof id === 'string' && loopChallengeIdSet.has(id),
    ) &&
    new Set(progress.completedChallengeIds).size ===
      progress.completedChallengeIds.length &&
    isLoopConfig(progress.lastConfig)
  )
}

export function isProgressV2(value: unknown): value is ProgressV2 {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const progress = value as Record<string, unknown>
  if (
    progress.version !== PROGRESS_VERSION ||
    !progress.lessons ||
    typeof progress.lessons !== 'object' ||
    Array.isArray(progress.lessons) ||
    !(progress.lastVisitedLessonId === null ||
      isLessonId(progress.lastVisitedLessonId))
  ) return false

  return Object.entries(progress.lessons).every(
    ([id, lessonProgress]) =>
      isLessonId(id) && isLessonProgressFor(id, lessonProgress),
  )
}

function normalizeProgressV2(value: unknown): ProgressV2 | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const candidate = value as Record<string, unknown>
  if (
    candidate.version !== PROGRESS_VERSION ||
    !candidate.lessons ||
    typeof candidate.lessons !== 'object' ||
    Array.isArray(candidate.lessons)
  ) return null

  const rawLessons = candidate.lessons as Record<string, unknown>
  const lessons: ProgressV2['lessons'] = {}
  for (const id of LESSONS.map((lesson) => lesson.id)) {
    if (!(id in rawLessons)) continue
    lessons[id] = isLessonProgressFor(id, rawLessons[id])
      ? cloneLessonProgress(rawLessons[id])
      : createDefaultLessonProgress(id)
  }

  return {
    version: PROGRESS_VERSION,
    lessons,
    lastVisitedLessonId: isLessonId(candidate.lastVisitedLessonId)
      ? candidate.lastVisitedLessonId
      : null,
  }
}

export function migrateProgressV1(progress: ProgressV1): ProgressV2 {
  return {
    version: PROGRESS_VERSION,
    lessons: {
      'loops-for': {
        guidedRunCompleted: progress.guidedRunCompleted,
        completedChallengeIds: [...progress.completedChallengeIds],
        savedState: { ...progress.lastConfig },
      },
    },
    lastVisitedLessonId: 'loops-for',
  }
}

function resolveStorage(
  suppliedStorage?: ProgressStorage | null,
): ProgressStorage | null {
  if (suppliedStorage !== undefined) return suppliedStorage

  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

/**
 * Load V2 progress and salvage valid lessons independently. When no V2 value
 * exists, a valid V1 value is migrated atomically: V1 is removed only after
 * writing V2 succeeds.
 */
export function loadProgress(
  storage?: ProgressStorage | null,
): ProgressV2 {
  const target = resolveStorage(storage)
  if (!target) return createDefaultProgress()

  try {
    const serialized = target.getItem(PROGRESS_STORAGE_KEY)
    if (serialized !== null) {
      const normalized = normalizeProgressV2(JSON.parse(serialized))
      return normalized ?? createDefaultProgress()
    }

    const legacySerialized = target.getItem(LEGACY_PROGRESS_STORAGE_KEY)
    if (legacySerialized === null) return createDefaultProgress()

    const legacyCandidate: unknown = JSON.parse(legacySerialized)
    if (!isProgressV1(legacyCandidate)) return createDefaultProgress()

    const migrated = migrateProgressV1(legacyCandidate)
    try {
      target.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(migrated))
      target.removeItem(LEGACY_PROGRESS_STORAGE_KEY)
    } catch {
      // The in-memory migration still lets the learner continue. Keeping V1
      // ensures a later load can retry without losing data.
    }
    return cloneProgress(migrated)
  } catch {
    return createDefaultProgress()
  }
}

/** Return false when storage is unavailable or the value is invalid. */
export function saveProgress(
  progress: ProgressV2,
  storage?: ProgressStorage | null,
): boolean {
  const target = resolveStorage(storage)
  if (!target || !isProgressV2(progress)) return false

  try {
    target.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress))
    return true
  } catch {
    return false
  }
}

/** Clear both current and legacy keys without touching other applications. */
export function clearProgress(storage?: ProgressStorage | null): boolean {
  const target = resolveStorage(storage)
  if (!target) return false

  let succeeded = true
  for (const key of [PROGRESS_STORAGE_KEY, LEGACY_PROGRESS_STORAGE_KEY]) {
    try {
      target.removeItem(key)
    } catch {
      succeeded = false
    }
  }
  return succeeded
}

export function getLessonProgress(
  progress: ProgressV2,
  id: LessonId,
): LessonProgress {
  const lessonProgress = progress.lessons[id]
  return lessonProgress
    ? cloneLessonProgress(lessonProgress)
    : createDefaultLessonProgress(id)
}

export function isLessonCompleted(
  progress: ProgressV2,
  id: LessonId,
): boolean {
  const lesson = getLessonById(id)
  if (!lesson || lesson.requiredChallengeIds.length === 0) return false
  const completed = getLessonProgress(progress, id).completedChallengeIds
  return lesson.requiredChallengeIds.every((challengeId) =>
    completed.includes(challengeId),
  )
}

export function getLessonProgressStatus(
  progress: ProgressV2,
  id: LessonId,
): LessonProgressStatus {
  if (isLessonCompleted(progress, id)) return 'completed'
  return progress.lessons[id] || progress.lastVisitedLessonId === id
    ? 'in-progress'
    : 'not-started'
}

export function getCourseProgress(progress: ProgressV2): CourseProgressSummary {
  const availableLessons = LESSONS.filter(isLessonAvailable)
  const totalChallenges = availableLessons.reduce(
    (total, lesson) => total + lesson.requiredChallengeIds.length,
    0,
  )
  const completedChallenges = availableLessons.reduce((total, lesson) => {
    const completedIds = getLessonProgress(
      progress,
      lesson.id,
    ).completedChallengeIds
    return total + lesson.requiredChallengeIds.filter((id) =>
      completedIds.includes(id),
    ).length
  }, 0)
  const completedLessons = availableLessons.filter((lesson) =>
    isLessonCompleted(progress, lesson.id),
  ).length

  return {
    completedLessons,
    totalLessons: availableLessons.length,
    completedChallenges,
    totalChallenges,
    percentage: totalChallenges === 0
      ? 0
      : Math.round((completedChallenges / totalChallenges) * 100),
  }
}

export function getContinueLearningLesson(
  progress: ProgressV2,
): LessonDefinition | undefined {
  if (progress.lastVisitedLessonId) {
    const lastVisited = getLessonById(progress.lastVisitedLessonId)
    if (lastVisited && isLessonAvailable(lastVisited)) return lastVisited
  }

  const available = LESSONS.filter(isLessonAvailable)
  return available.find((lesson) => !isLessonCompleted(progress, lesson.id))
    ?? available[0]
}

export function getContinueLearningPath(progress: ProgressV2): string {
  return getContinueLearningLesson(progress)?.path
    ?? '/learn/variables/basics'
}

export function isForLoopLessonCompleted(progress: ProgressV2): boolean {
  return isLessonCompleted(progress, 'loops-for')
}
