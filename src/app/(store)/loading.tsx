/** Shown the instant a link is tapped, while the next page renders on the server. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="rm-loadbar" aria-hidden />
      <section className="bg-ivory border-b border-line">
        <div className="container-x py-14 sm:py-20 flex flex-col items-center">
          <div className="rm-skel h-3 w-24" />
          <div className="rm-skel h-12 sm:h-14 w-64 sm:w-80 mt-5" />
        </div>
      </section>
      <div className="container-x pt-12 grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10 sm:gap-y-14">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i}>
            <div className="rm-skel aspect-[4/5]" />
            <div className="rm-skel h-4 w-3/4 mt-4" />
            <div className="rm-skel h-3 w-1/3 mt-2" />
          </div>
        ))}
      </div>
    </div>
  );
}
