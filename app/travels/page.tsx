import type { Metadata } from "next";
import TravelEditor from "@/components/travel-editor";
import {
  getTravelData,
  sortedTrips,
  travelStats,
  type Place,
  type Trip,
  type TravelDay,
} from "@/lib/travel";
import { isAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Travels",
  description: "Where I've been, where I stayed, and (mostly) what I ate.",
};

/* ----------------------------- date helpers ----------------------------- */

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function parseISO(d: string | undefined): Date | null {
  if (!d) return null;
  const dt = new Date(`${d}T00:00:00`);
  return isNaN(dt.getTime()) ? null : dt;
}

function fmtMonthDay(d: Date): string {
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

function formatRange(startISO: string, endISO?: string): string {
  const s = parseISO(startISO);
  if (!s) return "";
  const e = parseISO(endISO);
  if (!e || e.getTime() === s.getTime()) {
    return `${fmtMonthDay(s)}, ${s.getFullYear()}`;
  }
  if (s.getFullYear() !== e.getFullYear()) {
    return `${fmtMonthDay(s)}, ${s.getFullYear()} – ${fmtMonthDay(e)}, ${e.getFullYear()}`;
  }
  if (s.getMonth() === e.getMonth()) {
    return `${MONTHS[s.getMonth()]} ${s.getDate()}–${e.getDate()}, ${e.getFullYear()}`;
  }
  return `${fmtMonthDay(s)} – ${fmtMonthDay(e)}, ${e.getFullYear()}`;
}

function formatDayLabel(iso: string): string {
  const d = parseISO(iso);
  if (!d) return iso || "";
  return `${WEEKDAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/* ------------------------------- icons --------------------------------- */

function MapPinIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
    </svg>
  );
}
function CalendarIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
    </svg>
  );
}
function BedIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 7.5v9m0-3h18m0 3v-6a2.25 2.25 0 00-2.25-2.25H6.75A2.25 2.25 0 004.5 10.5M3 13.5h.008v.008H3v-.008zm4.5-3a1.5 1.5 0 113 0 1.5 1.5 0 01-3 0z" />
    </svg>
  );
}
function ForkIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 3v6.75m0 0a2.25 2.25 0 002.25-2.25V3m-4.5 0v4.5A2.25 2.25 0 008.25 9.75m0 0V21M15.75 21V3s2.25.75 2.25 4.5-2.25 4.5-2.25 4.5" />
    </svg>
  );
}
function CameraIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
    </svg>
  );
}

/* ------------------------------ subviews ------------------------------- */

function PlaceImage({
  src,
  alt,
  kind,
  className,
}: {
  src?: string;
  alt: string;
  kind: "hotel" | "restaurant";
  className?: string;
}) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className={`object-cover ${className ?? ""}`} loading="lazy" />;
  }
  const Icon = kind === "hotel" ? BedIcon : ForkIcon;
  return (
    <div
      className={`flex items-center justify-center bg-accent/5 text-accent ${className ?? ""}`}
    >
      <Icon className="h-6 w-6 opacity-60" />
    </div>
  );
}

function HotelRow({ hotel }: { hotel: Place }) {
  const inner = (
    <div className="flex items-center gap-3 border-t border-hairline py-2.5">
      <PlaceImage
        src={hotel.image}
        alt={hotel.name}
        kind="hotel"
        className="h-14 w-14 shrink-0 "
      />
      <div className="min-w-0 flex-1">
        <h4 className="font-semibold">Stayed at {hotel.name}</h4>
        {hotel.note && (
          <p className="truncate text-sm text-muted ">{hotel.note}</p>
        )}
      </div>
    </div>
  );
  return hotel.url ? (
    <a href={hotel.url} target="_blank" rel="noopener noreferrer" className="block hover:underline">
      {inner}
    </a>
  ) : (
    inner
  );
}

function RestaurantRow({ place }: { place: Place }) {
  const inner = (
    <div className="flex items-start gap-3 py-3">
      <PlaceImage
        src={place.image}
        alt={place.name}
        kind="restaurant"
        className="h-20 w-20 shrink-0"
      />
      <div className="min-w-0 space-y-0.5">
        <h4 className="font-semibold leading-tight text-ink ">
          {place.name}
        </h4>
        {place.dish && (
          <p className="flex items-start gap-1.5 text-sm text-accent ">
            <ForkIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{place.dish}</span>
          </p>
        )}
        {place.note && (
          <p className="text-sm text-muted">
            {place.note.replace(
              "The quiet hotel dinner alternative to a lively Shibuya meal.",
              "Dinner at the hotel offers a break from Shibuya’s bustle.",
            )}
          </p>
        )}
      </div>
    </div>
  );
  return place.url ? (
    <a href={place.url} target="_blank" rel="noopener noreferrer" className="block hover:underline">
      {inner}
    </a>
  ) : (
    inner
  );
}

function PhotoGallery({ photos, alt }: { photos: string[]; alt: string }) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {photos.map((src, i) => (
        <a
          key={i}
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className="group relative aspect-square overflow-hidden border border-rule "
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={`${alt} photo ${i + 1}`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </a>
      ))}
    </div>
  );
}

function DayBlock({ day, last }: { day: TravelDay; last: boolean }) {
  const restaurants = day.restaurants ?? [];
  const photos = day.photos ?? [];
  return (
    <div className="relative pl-7">
      {/* timeline rail */}
      <span
        className="absolute left-[7px] top-2 h-2.5 w-2.5 rounded-full bg-accent ring-4 ring-paper"
        aria-hidden
      />
      {!last && (
        <span
          className="absolute left-[11px] top-5 bottom-[-1.25rem] w-px bg-rule "
          aria-hidden
        />
      )}

      <div className="space-y-3">
        <div>
          <h3 className="headline text-[21px] text-ink">
            {day.title || formatDayLabel(day.date)}
          </h3>
          {day.title && (
            <p className="mt-1 font-mono text-xs text-muted">{formatDayLabel(day.date)}</p>
          )}
        </div>

        {day.notes && (
          <p className="text-[15px] leading-relaxed text-muted ">
            {day.notes
              .replace("the quieter design courtyards of Hannam", "Hannam’s less crowded design courtyards")
              .replace("the quieter design-minded detour", "a detour for design shops and a break from the crowds")
              .replace("the quiet alternative if the flight leaves later", "a place for a stroll if the flight leaves later")}
          </p>
        )}

        {day.hotel?.name && <HotelRow hotel={day.hotel} />}

        {restaurants.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-faint ">
              <ForkIcon className="h-3.5 w-3.5" />
              Ate
            </div>
            <ul className="divide-y divide-hairline border-t border-hairline">
              {restaurants.map((place, i) => (
                <li key={i}>
                  <RestaurantRow place={place} />
                </li>
              ))}
            </ul>
          </div>
        )}

        {photos.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-faint ">
              <CameraIcon className="h-3.5 w-3.5" />
              Photos
            </div>
            <PhotoGallery photos={photos} alt={day.title || day.date} />
          </div>
        )}
      </div>
    </div>
  );
}

function TripSection({ trip }: { trip: Trip }) {
  const days = [...(trip.days ?? [])].sort((a, b) =>
    (a.date || "").localeCompare(b.date || ""),
  );
  return (
    <section className="space-y-5 border-t border-rule pt-5">
      {/* Cover or header */}
      {trip.cover ? (
        <div className="relative overflow-hidden border border-rule ">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={trip.cover}
            alt={trip.title}
            className="h-52 w-full object-cover sm:h-64"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
            <h2 className="headline text-[28px] text-white sm:text-[34px]">
              {trip.title}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-white/80">
              <span className="inline-flex items-center gap-1">
                <MapPinIcon className="h-3.5 w-3.5" />
                {trip.location}
              </span>
              <span className="inline-flex items-center gap-1">
                <CalendarIcon className="h-3.5 w-3.5" />
                {formatRange(trip.startDate, trip.endDate)}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-1.5">
          <h2 className="headline text-[28px] sm:text-[34px]">
            {trip.title}
          </h2>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-muted ">
            <span className="inline-flex items-center gap-1 text-accent ">
              <MapPinIcon className="h-3.5 w-3.5" />
              {trip.location}
            </span>
            <span className="inline-flex items-center gap-1">
              <CalendarIcon className="h-3.5 w-3.5" />
              {formatRange(trip.startDate, trip.endDate)}
            </span>
          </div>
        </div>
      )}

      {trip.summary && (
        <p className="text-[15px] leading-relaxed text-muted ">
          {trip.summary}
        </p>
      )}

      {days.length > 0 ? (
        <div className="space-y-5">
          {days.map((day, i) => (
            <DayBlock key={day.id} day={day} last={i === days.length - 1} />
          ))}
        </div>
      ) : (
        <p className="text-sm text-faint">
          I’ll add the day-by-day log here.
        </p>
      )}
    </section>
  );
}

/* -------------------------------- page --------------------------------- */

export default async function TravelsPage() {
  const [data, admin] = await Promise.all([getTravelData(), isAdmin()]);
  const trips = sortedTrips(data);
  const stats = travelStats(data);

  return (
    <div className="space-y-6 px-4 py-10 sm:px-11">
      {/* Hero */}
      <header className="space-y-3">
        <h1 className="headline" style={{ fontSize: "clamp(40px, 6vw, 74px)" }}>
          Travels
        </h1>
        <p className="max-w-lg text-lg leading-relaxed text-muted">
          A running log of where I&apos;ve been, where I stayed, and (mostly)
          what I ate.
        </p>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-xs text-muted">
          <li>{stats.trips} {stats.trips === 1 ? "trip" : "trips"}</li>
          <li>{stats.places} {stats.places === 1 ? "place" : "places"}</li>
          <li>{stats.days} {stats.days === 1 ? "day" : "days"}</li>
          <li>{stats.restaurants} {stats.restaurants === 1 ? "meal" : "meals"} logged</li>
          <li>{stats.photos} {stats.photos === 1 ? "photo" : "photos"}</li>
        </ul>
      </header>

      {/* Trips */}
      {trips.length === 0 ? (
        <div className="border-t border-rule py-8">
          <p className="mt-3 text-muted ">
            No trips logged yet.
          </p>
          {admin && (
            <p className="mt-1 text-sm text-faint ">
              Tap the edit button to add your first trip.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-10">
          {trips.map((trip) => (
            <TripSection key={trip.id} trip={trip} />
          ))}
        </div>
      )}

      {/* Admin editor */}
      {admin && <TravelEditor data={data} />}
    </div>
  );
}
