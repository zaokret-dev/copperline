/* =========================================================
   Copperline Plumbing Co. | Dallas, TX
   Menu, live office status, leak triage, problem finder,
   ZIP checker, booking forms, image fallbacks.
   ========================================================= */
(function () {
  'use strict';

  var PHONE_DISPLAY = '(214) 555-0199';
  var PHONE_LINK = 'tel:+12145550199';
  var OFFICE_OPEN_HOUR = 7;   // 7 a.m. Dallas time
  var OFFICE_CLOSE_HOUR = 19; // 7 p.m. Dallas time
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Mobile menu ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');

  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('.sr-only').textContent = open ? 'Close menu' : 'Open menu';
  }

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      setMenu(!nav.classList.contains('is-open'));
    });
    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        setMenu(false);
        toggle.focus();
      }
    });
  }

  /* ---------- Live office status (Dallas time) ---------- */
  function dallasClock() {
    var now = new Date();
    var parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Chicago', weekday: 'short', hour: 'numeric', hourCycle: 'h23'
    }).formatToParts(now);
    var info = {};
    parts.forEach(function (p) { info[p.type] = p.value; });
    return {
      weekday: info.weekday,                 // "Mon" ... "Sun"
      hour: parseInt(info.hour, 10) % 24,    // 0-23
      label: new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit'
      }).format(now)                         // "2:21 PM"
    };
  }

  function updateOfficeStatus() {
    var top = document.getElementById('dispatch-status');
    var foot = document.getElementById('office-status');
    var clock;
    try { clock = dallasClock(); } catch (e) { return; }

    var isSunday = clock.weekday === 'Sun';
    var isOpen = !isSunday && clock.hour >= OFFICE_OPEN_HOUR && clock.hour < OFFICE_CLOSE_HOUR;
    var nextOpen;
    if (isOpen) {
      nextOpen = '';
    } else if (clock.weekday === 'Sat' && clock.hour >= OFFICE_CLOSE_HOUR) {
      nextOpen = 'Monday at 7 a.m.';
    } else if (isSunday) {
      nextOpen = 'Monday at 7 a.m.';
    } else if (clock.hour < OFFICE_OPEN_HOUR) {
      nextOpen = 'today at 7 a.m.';
    } else {
      nextOpen = 'tomorrow at 7 a.m.';
    }

    if (top) {
      top.textContent = isOpen
        ? 'Office open now. Emergency line 24/7.'
        : 'After hours. Emergency line open now.';
    }
    if (foot) {
      foot.textContent = isOpen
        ? 'It’s ' + clock.label + ' in Dallas. Office open until 7 p.m., emergency line 24/7.'
        : 'It’s ' + clock.label + ' in Dallas. Office opens ' + nextOpen + ' The emergency line is answered now.';
    }
  }

  updateOfficeStatus();
  setInterval(updateOfficeStatus, 60000);

  /* ---------- Leak triage (hero) ---------- */
  var triage = document.getElementById('triage');
  if (triage) {
    var triageButtons = triage.querySelectorAll('.triage-btn');
    triageButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        triageButtons.forEach(function (other) {
          other.setAttribute('aria-expanded', 'false');
          document.getElementById(other.getAttribute('aria-controls')).hidden = true;
        });
        var panel = document.getElementById(button.getAttribute('aria-controls'));
        button.setAttribute('aria-expanded', 'true');
        panel.hidden = false;
        triage.classList.add('has-choice');

        var firstInput = panel.querySelector('input');
        if (firstInput) {
          firstInput.focus({ preventScroll: true });
        } else {
          panel.focus({ preventScroll: true });
        }
        panel.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
      });
    });
  }

  /* ---------- Forms: validation + sending ---------- */
  function digitsOnly(value) { return (value || '').replace(/\D/g, ''); }

  function formatPhone(value) {
    var d = digitsOnly(value);
    if (d.length === 11 && d.charAt(0) === '1') d = d.slice(1);
    d = d.slice(0, 10);
    if (d.length > 6) return '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6);
    if (d.length > 3) return '(' + d.slice(0, 3) + ') ' + d.slice(3);
    return d;
  }

  function showError(input, message) {
    var field = input.closest('.field');
    if (!field) return;
    field.classList.add('has-error');
    input.setAttribute('aria-invalid', 'true');
    var error = field.querySelector('.field-error');
    if (!error) {
      error = document.createElement('span');
      error.className = 'field-error';
      error.id = input.id + '-error';
      field.appendChild(error);
    }
    error.textContent = message;
    input.setAttribute('aria-describedby', error.id);
  }

  function clearError(input) {
    var field = input.closest('.field');
    if (!field) return;
    field.classList.remove('has-error');
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
    var error = field.querySelector('.field-error');
    if (error) error.remove();
  }

  function validate(form) {
    var firstBad = null;
    var name = form.elements.name;
    var phone = form.elements.phone;
    var service = form.elements.service;
    var zip = form.elements.zip;

    [name, phone, service, zip].forEach(function (el) { if (el) clearError(el); });

    if (name && !name.value.trim()) {
      showError(name, 'Enter your name so we know who to ask for.');
      firstBad = firstBad || name;
    }
    if (phone) {
      var phoneDigits = digitsOnly(phone.value);
      if (phoneDigits.length === 11 && phoneDigits.charAt(0) === '1') phoneDigits = phoneDigits.slice(1);
      if (phoneDigits.length !== 10) {
        showError(phone, 'Enter a 10-digit phone number, like (214) 555-0123.');
        firstBad = firstBad || phone;
      }
    }
    if (zip && zip.value.trim() && !/^\d{5}$/.test(zip.value.trim())) {
      showError(zip, 'Enter a 5-digit ZIP code, like 75214.');
      firstBad = firstBad || zip;
    }
    if (service && !service.value) {
      showError(service, 'Choose what you need help with.');
      firstBad = firstBad || service;
    }
    return firstBad;
  }

  function setStatus(form, message, type) {
    var status = form.querySelector('.form-status');
    if (!status) return;
    status.className = 'form-status' + (type ? ' is-' + type : '');
    status.textContent = message;
  }

  document.querySelectorAll('.lead-form').forEach(function (form) {
    var submit = form.querySelector('[type="submit"]');
    var submitLabel = submit ? submit.textContent : '';

    if (form.elements.phone) {
      form.elements.phone.addEventListener('blur', function (event) {
        event.target.value = formatPhone(event.target.value);
      });
    }

    form.addEventListener('input', function (event) {
      if (event.target.closest('.field.has-error')) clearError(event.target);
    });
    form.addEventListener('change', function (event) {
      if (event.target.closest('.field.has-error')) clearError(event.target);
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (form.elements.phone) form.elements.phone.value = formatPhone(form.elements.phone.value);

      var firstBad = validate(form);
      if (firstBad) {
        setStatus(form, 'Check the fields marked in red.', 'error');
        firstBad.focus();
        return;
      }

      var data = {};
      new FormData(form).forEach(function (value, key) { data[key] = value; });
      data.page = window.location.href;

      var firstName = (data.name || '').trim().split(/\s+/)[0];
      var successText = 'Call back requested. Thanks, ' + firstName + '. We’ll call you at ' + data.phone + ', usually within the hour during office hours.';
      var endpoint = (form.getAttribute('data-endpoint') || '').trim();

      // Demo mode: no endpoint set. Add a Formspree / Cloudflare Worker URL to data-endpoint to receive requests.
      if (!endpoint) {
        setStatus(form, successText + ' (Demo: this form is not connected yet.)', 'ok');
        form.reset();
        return;
      }

      submit.disabled = true;
      submit.textContent = 'Sending…';
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })
        .then(function (response) {
          if (!response.ok) throw new Error('Request failed');
          setStatus(form, successText, 'ok');
          form.reset();
        })
        .catch(function () {
          setStatus(form, 'Your request didn’t go through. Call ' + PHONE_DISPLAY + ' and we’ll take it by phone.', 'error');
        })
        .finally(function () {
          submit.disabled = false;
          submit.textContent = submitLabel;
        });
    });
  });

  /* "Book ..." links preselect the service in the booking form */
  var bookService = document.getElementById('b-service');
  var bookName = document.getElementById('b-name');

  function preselect(service) {
    if (!bookService || !service) return;
    bookService.value = service;
    clearError(bookService);
    if (bookName) {
      setTimeout(function () { bookName.focus({ preventScroll: true }); }, reduceMotion ? 0 : 450);
    }
  }

  document.addEventListener('click', function (event) {
    var link = event.target.closest('[data-service]');
    if (link) preselect(link.getAttribute('data-service'));
  });

  /* ---------- Problem finder ---------- */
  var PROBLEMS = {
    flood: {
      level: 'now', badge: 'Call now', title: 'Water on the floor or ceiling',
      cause: 'Usually a burst or split supply line, a failed water heater, or a leaking toilet or appliance hose. Water coming from above often means an attic water heater or a pipe in the ceiling.',
      steps: [
        'Shut off the main water valve.',
        'If the water heater is leaking, turn it off: gas to “Pilot”, electric at the breaker.',
        'Keep away from outlets and the electrical panel if water is near them.',
        'Take photos for your insurance before you clean up.'
      ],
      cta: 'call'
    },
    nohot: {
      level: 'soon', badge: 'Book today or tomorrow', title: 'No hot water',
      cause: 'On a gas heater it’s often the pilot or the thermocouple. On an electric heater, a tripped breaker or a burned-out element. Tank heaters often wear out after 8 to 12 years.',
      steps: [
        'Check that the gas valve is on and the pilot is lit, or that the breaker hasn’t tripped.',
        'Look for water around the base of the tank.',
        'If the tank itself is leaking, turn it off and call us now.'
      ],
      cta: 'book', service: 'Water heater'
    },
    bill: {
      level: 'soon', badge: 'Book this week', title: 'Water bill jumped',
      cause: 'A running toilet is the most common reason. If every fixture is fine, the leak may be underground or under the slab.',
      steps: [
        'Turn off every tap and appliance that uses water.',
        'Watch the small leak indicator on your water meter for a few minutes. If it moves, water is escaping somewhere.',
        'Feel the floors for warm spots. That can mean a hot water line is leaking under the slab.'
      ],
      cta: 'book', service: 'Slab leak or hidden leak'
    },
    drain: {
      level: 'soon', badge: 'Book today if more than one drain', title: 'Slow or backed-up drain',
      cause: 'One slow drain is usually a local clog of hair, grease or soap. Several drains backing up at once, or a toilet that gurgles when the washer drains, points to the main sewer line.',
      steps: [
        'Stop using that drain so it doesn’t overflow.',
        'Skip chemical drain cleaners. They can damage pipes and burn whoever opens the line next.',
        'If sewage comes up in a tub or shower, stop using water in the house and call us.'
      ],
      cta: 'book', service: 'Drain or sewer'
    },
    smell: {
      level: 'soon', badge: 'Book this week', title: 'Sewer smell in the house',
      cause: 'Often a dried-out trap in a drain nobody uses, like a guest shower or a floor drain. It can also be a loose toilet seal or a blocked vent.',
      steps: [
        'Run water in every unused drain for a minute to refill the trap.',
        'Check whether the smell is strongest near one toilet. A toilet that rocks usually needs a new wax ring.',
        'If the smell stays, book an inspection. We can run a camera through the lines.'
      ],
      cta: 'book', service: 'Drain or sewer'
    },
    pressure: {
      level: 'plan', badge: 'Book when it suits you', title: 'Low water pressure',
      cause: 'At one faucet, it’s usually a clogged aerator or cartridge. In the whole house, it’s often a failing pressure-reducing valve, a main valve that isn’t fully open, or old corroded pipes.',
      steps: [
        'Unscrew the faucet aerator and rinse out the grit.',
        'Make sure the main shut-off valve is fully open.',
        'If the whole house is weak, book a pressure test.'
      ],
      cta: 'book', service: 'Repiping or water line'
    },
    frozen: {
      level: 'now', badge: 'Call now', title: 'Frozen pipe',
      cause: 'Pipes in outside walls, attics and garages freeze first during a hard freeze. Ice can split the pipe, and the leak starts when it thaws.',
      steps: [
        'Open the faucet on that line so melting water can flow out.',
        'Warm the pipe gently with a hair dryer. Never use an open flame.',
        'If you see a split or water starts spraying, shut off the main valve and call us.'
      ],
      cta: 'call'
    },
    gas: {
      level: 'now', badge: 'Leave the house first', title: 'You smell gas',
      cause: 'Natural gas has an added smell, like rotten eggs, so leaks get noticed. Treat it as an emergency until the gas company says it’s safe.',
      steps: [
        'Get everyone out of the house now.',
        'Don’t switch lights on or off, use a phone inside, or start a car in the garage.',
        'From outside, call 911 or Atmos Energy. Once it’s safe, call us to repair the gas line.'
      ],
      cta: 'gas'
    }
  };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function link(href, className, text, service) {
    var a = el('a', className, text);
    a.href = href;
    if (service) a.setAttribute('data-service', service);
    return a;
  }

  var result = document.getElementById('finder-result');
  var chips = document.querySelectorAll('.finder-chip');

  function showProblem(key) {
    var p = PROBLEMS[key];
    if (!p || !result) return;

    chips.forEach(function (chip) {
      chip.setAttribute('aria-pressed', String(chip.getAttribute('data-problem') === key));
    });

    result.className = 'finder-result level-' + p.level;
    result.textContent = '';

    result.appendChild(el('span', 'finder-badge', p.badge));
    result.appendChild(el('h3', '', p.title));

    var causeBlock = el('div', 'finder-block');
    causeBlock.appendChild(el('h4', '', 'What it usually means'));
    causeBlock.appendChild(el('p', '', p.cause));
    result.appendChild(causeBlock);

    var stepBlock = el('div', 'finder-block');
    stepBlock.appendChild(el('h4', '', 'What to do right now'));
    var list = el('ul');
    p.steps.forEach(function (step) { list.appendChild(el('li', '', step)); });
    stepBlock.appendChild(list);
    result.appendChild(stepBlock);

    var cta = el('div', 'finder-cta');
    if (p.cta === 'call') {
      cta.appendChild(link(PHONE_LINK, 'btn btn-hot', 'Call ' + PHONE_DISPLAY));
    } else if (p.cta === 'gas') {
      cta.appendChild(link('tel:911', 'btn btn-hot', 'Call 911'));
      cta.appendChild(link('#book', 'btn btn-outline', 'Book a gas line repair', 'Gas line'));
    } else {
      cta.appendChild(link('#book', 'btn btn-cold', 'Book a visit', p.service));
      cta.appendChild(link(PHONE_LINK, 'btn btn-outline', 'Call ' + PHONE_DISPLAY));
    }
    result.appendChild(cta);
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      showProblem(chip.getAttribute('data-problem'));
      if (window.innerWidth < 900) {
        result.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    });
  });

  /* ---------- ZIP checker ---------- */
  var zipForm = document.getElementById('zip-check');
  if (zipForm) {
    var zipInput = document.getElementById('zip-input');
    var zipResult = document.getElementById('zip-result');

    zipInput.addEventListener('input', function () {
      zipInput.value = digitsOnly(zipInput.value).slice(0, 5);
    });

    zipForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var zip = zipInput.value.trim();
      var prefix = zip.slice(0, 3);

      if (!/^\d{5}$/.test(zip)) {
        zipResult.className = 'zip-result is-error';
        zipResult.textContent = 'Enter a 5-digit ZIP code, like 75214.';
        zipInput.focus();
        return;
      }
      if (prefix === '752' || prefix === '753') {
        zipResult.className = 'zip-result is-yes';
        zipResult.textContent = 'Yes, ' + zip + ' is in Dallas. We serve your area, usually the same day.';
      } else if (prefix === '750' || prefix === '751') {
        zipResult.className = 'zip-result is-maybe';
        zipResult.textContent = zip + ' is in the Dallas area. Call ' + PHONE_DISPLAY + ' and we’ll confirm your address in a minute.';
      } else {
        zipResult.className = 'zip-result is-no';
        zipResult.textContent = zip + ' is outside our usual area. Call anyway. If we can’t come, we’ll tell you who can.';
      }
    });
  }

  /* ---------- Image fallback: keep the layout tidy if a photo fails ---------- */
  document.querySelectorAll('.media img').forEach(function (img) {
    function markMissing() {
      var holder = img.closest('.media');
      if (holder) holder.classList.add('is-missing');
    }
    if (img.complete && img.naturalWidth === 0 && img.currentSrc) {
      markMissing();
    } else {
      img.addEventListener('error', markMissing);
    }
  });

  /* ---------- Footer year ---------- */
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
