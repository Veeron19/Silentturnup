import Link from "next/link";
export default function Forbidden() {
  return <main className="mx-auto flex min-h-svh max-w-md flex-col justify-center gap-4 px-6"><h1 className="text-4xl">No access</h1><p className="text-mute">Your account does not have permission to open that page.</p><Link href="/" className="text-flame">Back to home</Link></main>;
}
