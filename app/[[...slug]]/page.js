'use client';
import { Suspense } from 'react';
import App from '@/components/shell';

export default function Page() {
  return <Suspense fallback={<div className="topbar" />}><App /></Suspense>;
}
