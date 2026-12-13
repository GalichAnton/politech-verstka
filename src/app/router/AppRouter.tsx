import { Route, Routes } from 'react-router';

import { AboutPage } from '@pages/about';
import { HomePage } from '@pages/home';
import { MatryoshkaPage } from '@pages/matryoshka';
import { NotFoundPage } from '@pages/not-found';
import { PlacesPage } from '@pages/places';
import { PracticePage } from '@pages/practice';
import { TaskOnePage } from '@pages/task-01';
import { TaskTwoPage } from '@pages/task-02';
import { TaskThreePage } from '@pages/task-03';
import { TaskFourPage } from '@pages/task-04';
import { TaskFivePage } from '@pages/task-05';

import { AppLayout } from '../layouts/AppLayout';

export function AppRouter() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="places" element={<PlacesPage />} />
        <Route path="practice" element={<PracticePage />} />
        <Route path="matryoshka" element={<MatryoshkaPage />} />
        <Route path="practice/task-01" element={<TaskOnePage />} />
        <Route path="practice/task-02" element={<TaskTwoPage />} />
        <Route path="practice/task-03" element={<TaskThreePage />} />
        <Route path="practice/task-04" element={<TaskFourPage />} />
        <Route path="practice/task-05" element={<TaskFivePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
