import Link from "next/link";
import { LogoMark } from "@/components/brand/Logo";

export default function NotFound() {
  return (
    <section className="grid min-h-svh place-items-center pt-[var(--nav-h)]">
      <div className="shell flex flex-col items-center gap-[var(--stack-2)] py-[var(--section)] text-center">
        <LogoMark className="h-auto w-24" />
        <h1 className="t-title">Off the path.</h1>
        <p className="max-w-[26rem]">This page is not here. Head back to the collection.</p>
        <Link href="/" className="btn mt-2">
          Back to the start
        </Link>
      </div>
    </section>
  );
}
