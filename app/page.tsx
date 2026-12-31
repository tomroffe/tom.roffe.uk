import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import PostList from "@/app/blog/components/post-list";
import { getCv } from "@/lib/cv";
import { getPosts } from "@/lib/posts";
import WaterlooBridge from "@/public/WaterlooBridge.svg";

async function LatestPosts() {
  const posts = await getPosts();
  // Nothing published, or no database: the page is complete without it.
  if (!posts?.length) return null;
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-12">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Latest posts
        </h2>
        <Link
          href="/blog"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-300"
        >
          All posts →
        </Link>
      </div>
      <PostList posts={posts.slice(0, 3)} headingLevel="h3" />
    </section>
  );
}

export default async function Home() {
  const { title } = await getCv();
  return (
    <main className="flex grow flex-col">
      <section className="relative isolate flex min-h-[calc(100svh-8.5rem)] grow overflow-hidden bg-slate-300 dark:bg-slate-700">
        <Image
          src={WaterlooBridge}
          className="absolute inset-0 -z-10 size-full object-cover object-bottom not-dark:invert"
          alt="London skyline of Waterloo bridge with the city and St Paul's in the background. Taken from the walk bridge at Charing Cross."
          loading="eager"
          fetchPriority="high"
        />
        <div className="mx-auto w-full max-w-6xl px-4 pt-[10vh]">
          <h1 className="text-5xl font-bold tracking-tight text-slate-900 sm:text-6xl dark:text-white">
            Tom Roffe
          </h1>
          <p className="mt-4 text-lg font-medium text-slate-700 sm:text-xl dark:text-slate-200">
            {title}
          </p>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            Writing about DevOps, tech and projects.
          </p>
          <div className="mt-8 flex gap-3">
            <Link
              href="/blog"
              className="rounded-lg bg-sky-700 px-5 py-2.5 font-medium text-white hover:bg-sky-800"
            >
              Read the blog
            </Link>
            <Link
              href="/cv"
              className="rounded-lg border border-slate-400 bg-white/70 px-5 py-2.5 font-medium text-slate-900 hover:bg-white dark:border-slate-500 dark:bg-slate-900/70 dark:text-white dark:hover:bg-slate-900"
            >
              View my CV
            </Link>
          </div>
        </div>
      </section>
      <Suspense>
        <LatestPosts />
      </Suspense>
    </main>
  );
}
