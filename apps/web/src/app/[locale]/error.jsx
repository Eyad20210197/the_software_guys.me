"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, retry }) {
  useEffect(() => { console.error(error); }, [error]);
  return <main className="public-state-page"><p className="mini">RECOVERABLE ERROR</p><h1>Something went wrong.<br /><span>حدث خطأ غير متوقع.</span></h1><p>Please try loading this page again.<br />يرجى محاولة تحميل الصفحة مرة أخرى.</p><button className="button primary" type="button" onClick={() => retry()}>Try again · حاول مرة أخرى</button></main>;
}

