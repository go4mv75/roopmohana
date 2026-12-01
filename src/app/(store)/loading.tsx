/** Shown the instant a link is tapped, while the next page renders on the server. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="rm-loadbar" aria-hidden />
      <section className="theme-light bg-night">
        <div className="container-x pt-14 sm:pt-20 pb-10">
          <div className="rm-skel rm-skel-night h-16 sm:h-24 w-56 sm:w-96" />
          <div className="rm-skel rm-skel-night h-4 w-72 max-w-full mt-6" />
          <div className="flex gap-4 mt-10">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="rm-skel rm-skel-night arch w-[76px] sm:w-[88px] aspect-[3/4] shrink-0" />
            ))}
          </div>
        </div>
      </section>
      <div className="container-x pt-14 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-12">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i}>
            <div className="rm-skel arch aspect-[4/5]" />
            <div className="rm-skel h-5 w-3/4 mt-8" />
            <div className="rm-skel h-3 w-1/3 mt-2" />
          </div>
        ))}
      </div>
    </div>
  );
}
