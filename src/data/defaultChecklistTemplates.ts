import type { ChecklistTemplate } from "../types";

const people = {
  groupId: "people-and-vehicles",
  groupTitle: "People and vehicles",
  groupDescription: "Driver, jockey and hook truck checks",
  groupIcon: "truck" as const,
  groupVariant: "standard" as const,
};

const machinery = {
  groupId: "machinery-and-equipment",
  groupTitle: "Machinery and equipment",
  groupDescription: "Forklifts, excavators and plant checks",
  groupIcon: "forklift" as const,
  groupVariant: "standard" as const,
};

const site = {
  groupId: "site-checks-and-follow-up",
  groupTitle: "Site checks and follow-up",
  groupDescription: "Area checks, faults and manager actions",
  groupIcon: "map-pin" as const,
  groupVariant: "warning" as const,
};

function template(
  partial: Omit<ChecklistTemplate, "id" | "sections"> & { items: string[] },
): ChecklistTemplate {
  return {
    ...partial,
    id: partial.slug,
    sections: [
      {
        id: `${partial.slug}-main`,
        title: partial.createsIssue ? "Fault details" : "Safety check",
        displayOrder: 1,
        items: partial.items.map((prompt, index) => ({
          id: `${partial.slug}-${index + 1}`,
          prompt,
          displayOrder: index + 1,
          requiresIssueOnFail: true,
        })),
      },
    ],
  };
}

export const defaultChecklistTemplates: ChecklistTemplate[] = [
  template({
    ...people,
    slug: "driver-check",
    title: "Driver Check",
    description: "Daily vehicle check before departure",
    icon: "truck",
    variant: "standard",
    displayOrder: 10,
    items: [
      "I am fit, rested and licensed to drive this vehicle.",
      "Vehicle lights, tyres, horn, brakes and steering have been checked.",
      "Vehicle is free of damage, leaks, loose items and unsafe conditions.",
    ],
  }),
  template({
    ...people,
    slug: "jockey-check",
    title: "Jockey Check",
    description: "Daily offsider check before departure",
    icon: "users",
    variant: "standard",
    displayOrder: 20,
    items: [
      "I am fit, rested and ready to work safely today.",
      "I have required PPE and equipment for the route.",
      "I understand my role in keeping the cabin safe and distraction free.",
    ],
  }),
  template({
    ...people,
    slug: "hook-truck-check",
    title: "Hook Truck Check",
    description: "Hook truck and bin safety check",
    icon: "factory",
    variant: "standard",
    displayOrder: 30,
    items: [
      "Hook lift, PTO and hydraulic hoses have been checked.",
      "Bin locking points are secure and the loaded truck is tarped where required.",
      "I am aware of vehicle height and load security requirements.",
    ],
  }),
  template({
    ...machinery,
    slug: "forklift-check",
    title: "Forklift Check",
    description: "Daily forklift pre-start check",
    icon: "forklift",
    variant: "standard",
    displayOrder: 40,
    items: [
      "Lights, horn, reverse buzzer, brakes and steering operate correctly.",
      "Tyres, tynes, lift, tilt, side-shift and rotate functions have been checked.",
      "Gas bottle, battery, warning labels and safety manuals are secure and legible.",
    ],
  }),
  template({
    ...machinery,
    slug: "excavator-check",
    title: "Excavator Check",
    description: "Daily excavator pre-start check",
    icon: "tractor",
    variant: "standard",
    displayOrder: 50,
    items: [
      "Tracks, grab, bucket, teeth and attachment pins have been checked.",
      "Hydraulic hoses, controls, lights and safety systems operate correctly.",
      "Access steps, handrails, fire extinguisher and exclusion zone are safe.",
    ],
  }),
  template({
    ...machinery,
    slug: "skid-steer-check",
    title: "Skid Steer Check",
    description: "Daily skid steer loader check",
    icon: "tractor",
    variant: "standard",
    displayOrder: 60,
    items: [
      "Seat belt, restraint bar and operator controls are working.",
      "Hydraulic hoses, bucket, forks and attachments are free of damage.",
      "Lights, reverse buzzer, fluids and battery condition have been checked.",
    ],
  }),
  template({
    ...machinery,
    slug: "shredder-check",
    title: "Shredder Check",
    description: "Slow speed shredder safety check",
    icon: "cog",
    variant: "standard",
    displayOrder: 70,
    items: [
      "Machine is switched off and locked out before inspection.",
      "Shafts, chamber, guards and access areas are clear and undamaged.",
      "Emergency stops, interlocks, gauges and safety equipment have been checked.",
    ],
  }),
  template({
    ...machinery,
    slug: "baler-check",
    title: "Baler Check",
    description: "Daily baler safety check",
    icon: "package-check",
    variant: "standard",
    displayOrder: 80,
    items: [
      "Machine is switched off and locked out before inspection.",
      "Guards, panels, chamber and access areas are clear and secure.",
      "Emergency stops, interlocks, gauges and safety equipment have been checked.",
    ],
  }),
  template({
    ...machinery,
    slug: "eps-densifier-check",
    title: "EPS Densifier Check",
    description: "Polystyrene densifier safety check",
    icon: "boxes",
    variant: "standard",
    displayOrder: 90,
    items: [
      "Machine is switched off and locked out before inspection.",
      "Chamber, guards, panels and surrounding access are clear and secure.",
      "Emergency stops, heating systems, labels and gauges have been checked.",
    ],
  }),
  template({
    ...machinery,
    slug: "scissor-lift-check",
    title: "Scissor Lift Check",
    description: "Daily scissor lift safety check",
    icon: "scissors",
    variant: "standard",
    displayOrder: 100,
    items: [
      "Platform, rails, gate and latches are secure and undamaged.",
      "Controls, emergency stop, alarms and safety systems operate correctly.",
      "Area is clear of obstruction before operation.",
    ],
  }),
  template({
    ...machinery,
    slug: "floor-scrubber-check",
    title: "Floor Scrubber Check",
    description: "Daily scrubber or sweeper check",
    icon: "cog",
    variant: "standard",
    displayOrder: 110,
    items: [
      "Machine is clean, tank is empty and free of debris.",
      "Brushes, pads, squeegee and deck movement have been checked.",
      "Battery, charger, controls and safety labels are in good condition.",
    ],
  }),
  template({
    ...machinery,
    slug: "extraction-ducting-check",
    title: "Extraction Ducting Check",
    description: "Check ducting, filters and debris",
    icon: "wind",
    variant: "standard",
    displayOrder: 120,
    items: [
      "Ducting is free of corrosion, visible damage and loose components.",
      "Filters, hoods and dampers are clean and functioning.",
      "Debris catchments are empty, clean and free of obstruction.",
    ],
  }),
  template({
    ...machinery,
    slug: "dumpmaster-check",
    title: "Dumpmaster Check",
    description: "Bin rotator safety check",
    icon: "rotate",
    variant: "standard",
    displayOrder: 130,
    items: [
      "Power supply, frame, lifting arms and bin cradle have been checked.",
      "Guards, panels, wheels and locking mechanism are secure.",
      "Surrounding area is free of debris, pedestrians and obstacles.",
    ],
  }),
  template({
    ...site,
    slug: "area-check",
    title: "Area Check",
    description: "Daily risk and hazard assessment",
    icon: "map-pin",
    variant: "standard",
    displayOrder: 140,
    items: [
      "Roadways, walkways, work areas and emergency equipment are clear and accessible.",
      "Waste areas are separated, contained and free of hazards.",
      "General storage, machinery storage and unloading bay are safe.",
    ],
  }),
  template({
    ...site,
    slug: "high-risk-area-check",
    title: "High Risk Area Check",
    description: "Smoke, heat, odour, paints, gas bottles and batteries",
    icon: "shield-alert",
    variant: "warning",
    displayOrder: 150,
    items: [
      "Paints, gas bottles, oils and batteries are separated and stored safely.",
      "High-risk areas are checked for smoke, spark, heat, odour and foreign objects.",
      "Spill kits and fire extinguishers are stocked, visible and accessible.",
    ],
  }),
  template({
    ...site,
    slug: "end-of-day-closing",
    title: "End of Day Closing",
    description: "Final yard and equipment shutdown check",
    icon: "door",
    variant: "standard",
    displayOrder: 160,
    items: [
      "Equipment is switched off, isolated and stored safely.",
      "Waste stockpiles, access paths and facility areas are safe for overnight.",
      "Doors, entrances, emergency exits, lights and power isolation have been checked.",
    ],
  }),
  template({
    ...site,
    slug: "report-fault",
    title: "Report Fault",
    description: "Report a safety issue or broken equipment",
    icon: "alert",
    variant: "danger",
    displayOrder: 170,
    createsIssue: true,
    items: [
      "Describe the safety issue or broken equipment.",
      "Describe the exact location.",
      "Describe any immediate action already taken.",
    ],
  }),
  template({
    ...site,
    slug: "service-repair",
    title: "Service / Repair",
    description: "Record service or repair work",
    icon: "wrench",
    variant: "standard",
    displayOrder: 180,
    items: [
      "Describe the equipment serviced or repaired.",
      "Describe the work completed.",
      "Note any further action required.",
    ],
  }),
  template({
    ...site,
    slug: "manager-follow-up",
    title: "Manager Follow-Up",
    description: "Complete action after a reported fault",
    icon: "user-check",
    variant: "standard",
    displayOrder: 190,
    items: [
      "Confirm the reported issue has been reviewed.",
      "Record the action taken.",
      "Confirm whether the issue is resolved or still needs attention.",
    ],
  }),
];

export function getFallbackGroups() {
  const groups = new Map<string, ChecklistTemplate>();

  for (const template of defaultChecklistTemplates) {
    if (!groups.has(template.groupId)) {
      groups.set(template.groupId, template);
    }
  }

  return Array.from(groups.values()).map((template) => ({
    id: template.groupId,
    heading: template.groupTitle,
    description: template.groupDescription,
    icon: template.groupIcon,
    variant: template.groupVariant,
  }));
}
