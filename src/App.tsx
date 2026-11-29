/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { WorkspaceProvider } from './app/providers/WorkspaceContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { WorkspaceShell } from './components/layout/WorkspaceShell';

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceProvider>
        <WorkspaceShell />
      </WorkspaceProvider>
    </ErrorBoundary>
  );
}
