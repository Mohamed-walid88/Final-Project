import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getProfile, isLoggedIn } from '../api';
import Loading from './Loading';

export default function ProtectedRoute({ children, allowedRoles }) {
  const location = useLocation();
  const loggedIn = isLoggedIn();
  const [checkingRole, setCheckingRole] = useState(Boolean(allowedRoles && loggedIn));
  const [authorized, setAuthorized] = useState(!allowedRoles);

  useEffect(() => {
    if (!loggedIn) {
      setCheckingRole(false);
      setAuthorized(false);
      return;
    }

    if (!allowedRoles || allowedRoles.length === 0) {
      setCheckingRole(false);
      setAuthorized(true);
      return;
    }

    let isMounted = true;
    setCheckingRole(true);

    getProfile()
      .then((user) => {
        if (!isMounted) return;
        const userRole = user?.role || 'student';
        setAuthorized(allowedRoles.includes(userRole));
      })
      .catch(() => {
        if (isMounted) setAuthorized(false);
      })
      .finally(() => {
        if (isMounted) setCheckingRole(false);
      });

    return () => {
      isMounted = false;
    };
  }, [loggedIn, allowedRoles]);

  // منع غير المسجلين وتحويلهم لصفحة Login مع حفظ الصفحة اللي كانوا رايحينها
  if (!loggedIn) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (checkingRole) {
    return <Loading message="Verifying permissions…" fullScreen />;
  }

  // منع أي يوزر من دخول صفحات مش من صلاحياته (مثل صفحات الأدمن)
  if (!authorized) {
    return <Navigate to="/" replace />;
  }

  return children;
}