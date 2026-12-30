const challengesByDay = [
  [
    ['Selfie Sunday', 'Share a selfie with your car or motorbike in the photo.'],
    ['Scenic Sunday', 'Share a photo of your car or motorbike with a scenic backdrop.'],
    ['Sunset Sunday', 'Share a photo of your car or motorbike at sunset or in golden-hour light.'],
    ['Shiny Sunday', 'Share a photo showing off your freshly cleaned car or motorbike.'],
    ['Story Sunday', 'Share a favourite photo of your car or motorbike and tell us the story behind it.']
  ],
  [
    ['Moody Monday', 'Share a photo of your car or motorbike with a moody atmosphere, such as shadows, fog or rain.'],
    ['Mirror Monday', 'Share a photo of your car or motorbike reflected in a mirror, window or puddle.'],
    ['Monochrome Monday', 'Share a black-and-white photo of your car or motorbike.'],
    ['Modification Monday', 'Share a photo of a modification or personal touch on your car or motorbike and tell us about it.'],
    ['Memory Monday', 'Share an older photo of your car or motorbike and tell us when or where it was taken.']
  ],
  [
    ['Tail End Tuesday', 'Share a photo showing the rear end of your car or motorbike.'],
    ['Two Wheels or Four Tuesday', 'Share a full photo of your car or motorbike and tell us what you love about it.'],
    ['Tyre Tuesday', 'Share a close-up photo of a tyre on your car or motorbike.'],
    ['Treasure Tuesday', 'Share a photo of your favourite detail on your car or motorbike and tell us why you like it.'],
    ['Trip Tuesday', 'Share a photo of your car or motorbike from a favourite trip or destination.']
  ],
  [
    ['Wheel Wednesday', 'Share a photo showing a wheel on your car or motorbike.'],
    ['Wide Shot Wednesday', 'Share a wide-angle photo showing your car or motorbike and its surroundings.'],
    ['Workshop Wednesday', 'Share a photo of your car or motorbike being worked on, or parked in your workshop or garage.'],
    ['Weather Wednesday', 'Share a photo of your car or motorbike in your favourite weather.'],
    ['Winding Road Wednesday', 'Share a photo of your car or motorbike parked safely near a winding road.']
  ],
  [
    ['Two for Thursday', 'Share a photo featuring two cars, two motorbikes, or one of each.'],
    ['Throwback Thursday', 'Share a throwback photo of your current or previous car or motorbike.'],
    ['Texture Thursday', 'Share a close-up photo of an interesting texture on your car or motorbike, such as paint, leather or metal.'],
    ['Touring Thursday', 'Share a photo of your car or motorbike ready for a journey, with luggage or a favourite destination in view.'],
    ['Through the Lens Thursday', 'Share a creative photo of your car or motorbike framed through a doorway, window or other object.']
  ],
  [
    ['Front End Friday', 'Share a photo showing the front end of your car or motorbike.'],
    ['Feature Friday', 'Share your favourite photo of your car or motorbike and tell us a little about your ride.'],
    ['Fresh Friday', 'Share a photo of your freshly cleaned car or motorbike.'],
    ['Flashback Friday', 'Share a photo of your car or motorbike from a past meet or event.'],
    ['Favourite Angle Friday', 'Share a photo of your car or motorbike taken from your favourite angle.']
  ],
  [
    ['Sideshot Saturday', 'Share a photo showing the side profile of your car or motorbike.'],
    ['Sunshine Saturday', 'Share a photo of your car or motorbike out in the sunshine.'],
    ['Stance Saturday', 'Share a low-angle photo showing the stance of your car or motorbike while it is safely parked.'],
    ['Spotlight Saturday', 'Share a close-up photo of a detail on your car or motorbike that deserves the spotlight.'],
    ['Squad Saturday', 'Share a group photo featuring your car or motorbike alongside other rides.']
  ]
];

const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const heading = document.getElementById('day-heading');
const grid = document.getElementById('challenges');
let displayedDay = -1;

function showTodaysChallenges() {
  const day = new Date().getDay();
  if (day === displayedDay) return;
  displayedDay = day;
  heading.textContent = dayNames[day] + "'s challenges";
  grid.replaceChildren();

  challengesByDay[day].forEach(function (challenge, index) {
    const card = document.createElement('article');
    const title = document.createElement('h3');
    const message = document.createElement('textarea');
    const button = document.createElement('button');
    const status = document.createElement('span');

    card.className = 'template-card';
    title.id = 'challenge-title-' + index;
    title.textContent = challenge[0];
    message.readOnly = true;
    message.setAttribute('aria-labelledby', title.id);
    message.value = '📸 ' + challenge[0].toUpperCase() + ' 🚗🏍️\n\n' +
      challenge[1] + '\n\nAll cars and motorbikes welcome! Drop your photos below 👇\n\n— Team Unbound';
    button.type = 'button';
    button.className = 'btn white';
    button.textContent = 'COPY MESSAGE';
    status.className = 'copy-status';
    status.setAttribute('role', 'status');
    button.addEventListener('click', async function () {
      try {
        await navigator.clipboard.writeText(message.value);
        status.textContent = 'Message copied.';
      } catch (error) {
        message.focus();
        message.select();
        status.textContent = 'Could not copy automatically. Copy the selected text manually.';
      }
    });
    card.append(title, message, button, status);
    grid.append(card);
  });
}

showTodaysChallenges();
setInterval(showTodaysChallenges, 1000);
document.addEventListener('visibilitychange', function () {
  if (!document.hidden) showTodaysChallenges();
});
