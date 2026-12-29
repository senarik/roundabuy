const COL = [
    "#2f74e8",
    "#ef5b2b",
    "#7a4fe0",
    "#0f9d75",
    "#d98a00",
    "#e0457f",
    "#1593b5",
    "#8d5a3b",
    "#c2452d",
    "#4a5568",
    "#5b7f2b",
    "#1c62b9",
  ],
  MONO = ["W", "SR", "SS", "T", "BJ", "MF", "TJ", "LQ", "KK", "•", "WG", "CO"],
  CH = [0, 1, 2, 3, 5, 6, 8, 10, 4, 11],
  CLUB = (c) => c === 4 || c === 11,
  OWN = GROUPS.indexOf("Pantry");
const $ = (i) => document.getElementById(i),
  KEY = "trip-planner-1",
  calm = matchMedia("(prefers-reduced-motion:reduce)");
const probe = document.createElement("i");
probe.style.cssText = "position:absolute;visibility:hidden";
document.body.append(probe);
