import { useState } from "react";
import { getProfilePictureUrl } from "../services/authService";

/** The user's picture, or their initial if there is none or it can't be loaded. */
export default function Avatar({ user, className = "h-11 w-11 text-base" }) {
  const [failedPicture, setFailedPicture] = useState(null);
  const picture = user?.profilePicture;

  if (picture && picture !== failedPicture) {
    return (
      <img
        src={getProfilePictureUrl(picture)}
        alt=""
        onError={() => setFailedPicture(picture)}
        className={`shrink-0 rounded-full bg-accent-soft object-cover ${className}`}
      />
    );
  }

  const initial = (user?.fullName || user?.email || "?").trim().charAt(0).toUpperCase();
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-accent-soft font-medium text-fg ${className}`}
    >
      {initial}
    </span>
  );
}
