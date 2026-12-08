export type CaseStatus =
  | "reported" | "accepted" | "on_the_way" | "reached" | "in_treatment"
  | "returned_to_area" | "adopted" | "in_shelter" | "passed_away"
  | "not_found" | "duplicate" | "invalid";

export const STATUS_LABEL: Record<CaseStatus, string> = {
  reported: "Reported",
  accepted: "Team accepted",
  on_the_way: "On the way",
  reached: "Reached the animal",
  in_treatment: "In treatment",
  returned_to_area: "Returned to its area",
  adopted: "Adopted",
  in_shelter: "Staying in a shelter",
  passed_away: "Passed away",
  not_found: "Animal not found",
  duplicate: "Duplicate report",
  invalid: "Closed: not valid",
};

export const STATUS_HINT: Partial<Record<CaseStatus, string>> = {
  reported: "Nearby teams have been alerted.",
  accepted: "A rescue team has taken this case.",
  on_the_way: "The team is heading to the location.",
  reached: "The team has reached the animal.",
  in_treatment: "The animal is being treated and vaccinated if needed.",
  returned_to_area: "Healthy again and returned to where it was found.",
  adopted: "The animal found a home.",
  in_shelter: "The animal is safe in a shelter.",
  passed_away: "We're sorry. The team did what they could.",
  not_found: "The team could not find the animal at the location.",
  duplicate: "This animal was already reported in another case.",
  invalid: "This report was closed by the team or an admin.",
};

export const OUTCOMES: CaseStatus[] = [
  "returned_to_area", "adopted", "in_shelter", "passed_away", "not_found", "duplicate", "invalid",
];

export const isClosed = (s: CaseStatus) => OUTCOMES.includes(s);

export const ANIMALS = [
  { value: "dog", label: "Dog", emoji: "🐕" },
  { value: "cat", label: "Cat", emoji: "🐈" },
  { value: "cow", label: "Cow", emoji: "🐄" },
  { value: "bird", label: "Bird", emoji: "🐦" },
  { value: "monkey", label: "Monkey", emoji: "🐒" },
  { value: "other", label: "Other", emoji: "🐾" },
] as const;

// Add verified local animal helpline numbers here. Do not guess them.
export const HELPLINES: { name: string; phone: string }[] = [];
