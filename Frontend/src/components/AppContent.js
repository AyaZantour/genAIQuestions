import React, { Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { CContainer, CSpinner } from '@coreui/react'
import routes from '../routes'

const AppContent = () => {
  return (
    <CContainer className="px-4" lg>
      <Suspense
        fallback={
          <div className="pt-3 text-center">
            <CSpinner color="primary" variant="grow" />
          </div>
        }
      >
        <Routes>
  {routes.map((route, idx) =>
    route.element ? (
      <Route key={idx} path={route.path} element={route.element} />
    ) : null
  )}
  <Route path="/" element={<Navigate to="/dashboard" replace />} />
  <Route path="*" element={<Navigate to="/question-form" replace />} />
</Routes>

      </Suspense>
    </CContainer>
  )
}

export default React.memo(AppContent)
