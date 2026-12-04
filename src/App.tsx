import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { PageBoundary, PageLoading } from './components/PageBoundary'
import { RouteExperience } from './components/RouteExperience'
import { SiteFooter, SiteHeader } from './components/SiteChrome'
import { HomePage } from './pages/HomePage'

const LearnPage = lazy(() => import('./pages/LearnPage').then(module => ({ default: module.LearnPage })))
const ForLoopLabPage = lazy(() => import('./pages/ForLoopLabPage').then(module => ({ default: module.ForLoopLabPage })))
const WhileLoopLessonPage = lazy(() => import('./pages/WhileLoopLessonPage').then(module => ({ default: module.WhileLoopLessonPage })))
const LoopControlLessonPage = lazy(() => import('./pages/LoopControlLessonPage').then(module => ({ default: module.LoopControlLessonPage })))
const VariablesBasicsPage = lazy(() => import('./pages/VariablesBasicsPage').then(module => ({ default: module.VariablesBasicsPage })))
const ConditionalsLessonPage = lazy(() => import('./pages/ConditionalsLessonPage').then(module => ({ default: module.ConditionalsLessonPage })))
const FunctionLessonPage = lazy(() => import('./pages/FunctionLessonPage').then(module => ({ default: module.FunctionLessonPage })))
const ArrayLessonPage = lazy(() => import('./pages/ArrayLessonPage').then(module => ({ default: module.ArrayLessonPage })))
const PointerLessonPage = lazy(() => import('./pages/PointerLessonPage').then(module => ({ default: module.PointerLessonPage })))
const PointerSwapLessonPage = lazy(() => import('./pages/PointerSwapLessonPage').then(module => ({ default: module.PointerSwapLessonPage })))
const PointerTraversalLessonPage = lazy(() => import('./pages/PointerTraversalLessonPage').then(module => ({ default: module.PointerTraversalLessonPage })))
const StringPointerLessonPage = lazy(() => import('./pages/StringPointerLessonPage').then(module => ({ default: module.StringPointerLessonPage })))
const SwitchLessonPage = lazy(() => import('./pages/SwitchLessonPage').then(module => ({ default: module.SwitchLessonPage })))
const RecursionLessonPage = lazy(() => import('./pages/RecursionLessonPage').then(module => ({ default: module.RecursionLessonPage })))
const MatrixLessonPage = lazy(() => import('./pages/MatrixLessonPage').then(module => ({ default: module.MatrixLessonPage })))
const SearchLessonPage = lazy(() => import('./pages/SearchLessonPage').then(module => ({ default: module.SearchLessonPage })))
const BinarySearchLessonPage = lazy(() => import('./pages/BinarySearchLessonPage').then(module => ({ default: module.BinarySearchLessonPage })))
const SelectionSortLessonPage = lazy(() => import('./pages/SelectionSortLessonPage').then(module => ({ default: module.SelectionSortLessonPage })))
const InsertionSortLessonPage = lazy(() => import('./pages/InsertionSortLessonPage').then(module => ({ default: module.InsertionSortLessonPage })))
const BubbleSortLessonPage = lazy(() => import('./pages/BubbleSortLessonPage').then(module => ({ default: module.BubbleSortLessonPage })))

const StringCopyLessonPage = lazy(() => import('./pages/StringCopyLessonPage').then(module => ({ default: module.StringCopyLessonPage })))

const ArrayParameterLessonPage = lazy(() => import('./pages/ArrayParameterLessonPage').then(module => ({ default: module.ArrayParameterLessonPage })))

const StringComparisonLessonPage = lazy(() => import('./pages/StringComparisonLessonPage').then(module => ({ default: module.StringComparisonLessonPage })))

const ConstPointerLessonPage = lazy(() => import('./pages/ConstPointerLessonPage').then(module => ({ default: module.ConstPointerLessonPage })))

const StructureLessonPage = lazy(() => import('./pages/StructureLessonPage').then(module => ({ default: module.StructureLessonPage })))
const StructureArrayLessonPage = lazy(() => import('./pages/StructureArrayLessonPage').then(module => ({ default: module.StructureArrayLessonPage })))
const StructurePointerLessonPage = lazy(() => import('./pages/StructurePointerLessonPage').then(module => ({ default: module.StructurePointerLessonPage })))
const AllocationLessonPage = lazy(() => import('./pages/AllocationLessonPage').then(module => ({ default: module.AllocationLessonPage })))
const ReallocationLessonPage = lazy(() => import('./pages/ReallocationLessonPage').then(module => ({ default: module.ReallocationLessonPage })))
const FileReadingLessonPage = lazy(() => import('./pages/FileReadingLessonPage').then(module => ({ default: module.FileReadingLessonPage })))
const FileCharacterLessonPage = lazy(() => import('./pages/FileCharacterLessonPage').then(module => ({ default: module.FileCharacterLessonPage })))

const IntegerParsingLessonPage = lazy(() => import('./pages/IntegerParsingLessonPage').then(module => ({ default: module.IntegerParsingLessonPage })))

const ScoreFileLessonPage = lazy(() => import('./pages/ScoreFileLessonPage').then(module => ({ default: module.ScoreFileLessonPage })))

const StructureFunctionLessonPage = lazy(() => import('./pages/StructureFunctionLessonPage').then(module => ({ default: module.StructureFunctionLessonPage })))

const MemoryOwnershipLessonPage = lazy(() => import('./pages/MemoryOwnershipLessonPage').then(module => ({ default: module.MemoryOwnershipLessonPage })))

const RecordFileLessonPage = lazy(() => import('./pages/RecordFileLessonPage').then(module => ({ default: module.RecordFileLessonPage })))

const GradebookProjectPage = lazy(() => import('./pages/GradebookProjectPage').then(module => ({ default: module.GradebookProjectPage })))

const LinkedQueueLessonPage = lazy(() => import('./pages/LinkedQueueLessonPage').then(module => ({ default: module.LinkedQueueLessonPage })))
const LinkedStackLessonPage = lazy(() => import('./pages/LinkedStackLessonPage').then(module => ({ default: module.LinkedStackLessonPage })))
const ListReverseLessonPage = lazy(() => import('./pages/ListReverseLessonPage').then(module => ({ default: module.ListReverseLessonPage })))
const ListRemovalLessonPage = lazy(() => import('./pages/ListRemovalLessonPage').then(module => ({ default: module.ListRemovalLessonPage })))
const TailInsertLessonPage = lazy(() => import('./pages/TailInsertLessonPage').then(module => ({ default: module.TailInsertLessonPage })))
const LinkedListLessonPage = lazy(() => import('./pages/LinkedListLessonPage').then(module => ({ default: module.LinkedListLessonPage })))
const SortedRecordsProjectPage = lazy(() => import('./pages/SortedRecordsProjectPage').then(module => ({ default: module.SortedRecordsProjectPage })))
const RecordEraseProjectPage = lazy(() => import('./pages/RecordEraseProjectPage').then(module => ({ default: module.RecordEraseProjectPage })))
const DynamicRecordsProjectPage = lazy(() => import('./pages/DynamicRecordsProjectPage').then(module => ({ default: module.DynamicRecordsProjectPage })))
const ScoreRangeProjectPage = lazy(() => import('./pages/ScoreRangeProjectPage').then(module => ({ default: module.ScoreRangeProjectPage })))

export default function App() {
  const { pathname } = useLocation()
  return (
    <div className="site-frame">
      <a className="skip-link" href="#main-content">跳至主要內容</a>
      <RouteExperience />
      <SiteHeader />
      <main id="main-content">
        <PageBoundary key={pathname}>
          <Suspense fallback={<PageLoading />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/learn" element={<LearnPage />} />
              <Route path="/learn/variables/basics" element={<VariablesBasicsPage />} />
              <Route path="/learn/conditionals/if-else" element={<ConditionalsLessonPage />} />
              <Route path="/learn/conditionals/switch" element={<SwitchLessonPage />} />
              <Route path="/learn/loops/for" element={<ForLoopLabPage />} />
              <Route path="/learn/loops/while-do-while" element={<WhileLoopLessonPage />} />
              <Route path="/learn/loops/break-continue" element={<LoopControlLessonPage />} />
              <Route path="/learn/functions/basics" element={<FunctionLessonPage />} />
              <Route path="/learn/functions/recursion" element={<RecursionLessonPage />} />
              <Route path="/learn/arrays/basics" element={<ArrayLessonPage />} />
              <Route path="/learn/arrays/matrices" element={<MatrixLessonPage />} />
              <Route path="/learn/arrays/search" element={<SearchLessonPage />} />
              <Route path="/learn/arrays/binary-search" element={<BinarySearchLessonPage />} />
              <Route path="/learn/arrays/selection-sort" element={<SelectionSortLessonPage />} />
              <Route path="/learn/arrays/insertion-sort" element={<InsertionSortLessonPage />} />
              <Route path="/learn/arrays/bubble-sort" element={<BubbleSortLessonPage />} />
              <Route path="/learn/arrays/string-copy" element={<StringCopyLessonPage />} />
              <Route path="/learn/arrays/string-comparison" element={<StringComparisonLessonPage />} />
              <Route path="/learn/pointers/basics" element={<PointerLessonPage />} />
              <Route path="/learn/pointers/swap" element={<PointerSwapLessonPage />} />
              <Route path="/learn/pointers/traversal" element={<PointerTraversalLessonPage />} />
              <Route path="/learn/pointers/strings" element={<StringPointerLessonPage />} />
              <Route path="/learn/pointers/array-parameters" element={<ArrayParameterLessonPage />} />
              <Route path="/learn/pointers/const" element={<ConstPointerLessonPage />} />
              <Route path="/learn/structures/basics" element={<StructureLessonPage />} />
              <Route path="/learn/structures/arrays" element={<StructureArrayLessonPage />} />
              <Route path="/learn/structures/pointers" element={<StructurePointerLessonPage />} />
              <Route path="/learn/structures/functions" element={<StructureFunctionLessonPage />} />
              <Route path="/learn/memory/allocation" element={<AllocationLessonPage />} />
              <Route path="/learn/memory/reallocation" element={<ReallocationLessonPage />} />
              <Route path="/learn/memory/ownership" element={<MemoryOwnershipLessonPage />} />
              <Route path="/learn/files/reading" element={<FileReadingLessonPage />} />
              <Route path="/learn/files/characters" element={<FileCharacterLessonPage />} />
              <Route path="/learn/files/integer-parsing" element={<IntegerParsingLessonPage />} />
              <Route path="/learn/files/score-statistics" element={<ScoreFileLessonPage />} />
              <Route path="/learn/files/record-filter" element={<RecordFileLessonPage />} />
              <Route path="/learn/projects/gradebook" element={<GradebookProjectPage />} />
              <Route path="/learn/queues/linked" element={<LinkedQueueLessonPage />} />
              <Route path="/learn/stacks/linked" element={<LinkedStackLessonPage />} />
              <Route path="/learn/linked-lists/reverse" element={<ListReverseLessonPage />} />
              <Route path="/learn/linked-lists/removal" element={<ListRemovalLessonPage />} />
              <Route path="/learn/linked-lists/tail-insert" element={<TailInsertLessonPage />} />
              <Route path="/learn/linked-lists/traversal" element={<LinkedListLessonPage />} />
              <Route path="/learn/projects/sorted-records" element={<SortedRecordsProjectPage />} />
              <Route path="/learn/projects/record-erase" element={<RecordEraseProjectPage />} />
              <Route path="/learn/projects/dynamic-records" element={<DynamicRecordsProjectPage />} />
              <Route path="/learn/projects/score-range" element={<ScoreRangeProjectPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </PageBoundary>
      </main>
      <SiteFooter />
    </div>
  )
}
