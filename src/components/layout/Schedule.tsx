"use client";
import { Fragment, useEffect, useState } from "react";
import { storeStatus, weekdays, type Business, type Hours } from "@/lib/site/model";
function hours(h: Hours) {
  return h.opens && h.closes
    ? h.opens + " a " + h.closes + (h.closes < h.opens ? " del día siguiente" : "")
    : "Cerrado";
}
export function Schedule({ shop }: { shop: Business }) {
  const [now, tick] = useState(0);
  useEffect(() => {
    const refresh = () => tick(Date.now()),
      first = setTimeout(refresh, 0),
      timer = setInterval(refresh, 15000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);
  const groups = new Map<string, string[]>();
  shop.hours.forEach((h, i) =>
    groups.set(hours(h), [...(groups.get(hours(h)) ?? []), weekdays[i]]),
  );
  return (
    <>
      {now > 0 && <p className="text-sun mb-2 font-bold">{storeStatus(shop, now)}</p>}
      <dl>
        {Array.from(groups, ([time, days]) => (
          <Fragment key={time}>
            <dt>{days.join(", ")}</dt>
            <dd>{time}</dd>
          </Fragment>
        ))}
        {shop.special.map((h) => (
          <Fragment key={h.date}>
            <dt>
              {h.date} {h.note}
            </dt>
            <dd>{hours(h)}</dd>
          </Fragment>
        ))}
      </dl>
    </>
  );
}
