var strokeWidth = 2;
var svgCenter = {
    x: 2500,
    y: 2500
};
var svgNS = 'http://www.w3.org/2000/svg';
var innerCircleRadius = 50;
var circleSpacing = 10;
var pathLengthCutoff = 5;
var doubleFirstNameCutoff = 3;

function getPersonWidth(pathLength) {
    return pathLength > pathLengthCutoff ? 150 : 50;
}

function rotate(value) {
  document.getElementById('svgcontext').style.transform = "rotate(" + value + "deg)";
}

function polarToCartesian(center, radius, angleInDegrees) {
    var angleInRadians = angleInDegrees * Math.PI / 180.0;
    return {
        x: center.x + radius * Math.cos(angleInRadians),
        y: center.y + radius * Math.sin(angleInRadians)
    };
}
function describeArc(center, radius, startAngle, endAngle){
    var start = polarToCartesian(center, radius, endAngle);
    var end = polarToCartesian(center, radius, startAngle);

    var arcSweep = endAngle - startAngle <= 180 ? 0 : 1;

    return [
        'M', start.x, start.y, 
        'A', radius, radius, 0, arcSweep, 0, end.x, end.y,
    ].join(' ');
}
function describeArcs(center, innerRadius, outerRadius, angles){
    var innerStart = polarToCartesian(center, innerRadius, angles.start);
    var innerEnd = polarToCartesian(center, innerRadius, angles.end);

    var outerStart = polarToCartesian(center, outerRadius, angles.start);
    var outerEnd = polarToCartesian(center, outerRadius, angles.end);

    var arcSweep1 = angles.end - angles.start <= 180 ? 0 : 1;

    return [
        'M', innerStart.x, innerStart.y, 
        'A', innerRadius, innerRadius, 0, 0, 1, innerEnd.x, innerEnd.y,
        'L', outerEnd.x, outerEnd.y,
        'A', outerRadius, outerRadius, 0, 0, 0, outerStart.x, outerStart.y,
        'L', innerStart.x, innerStart.y,
    ].join(' ');
}

function describeLine(start, end) {
    return [
        'M', start.x, start.y,
        'L', end.x, end.y
    ].join(' ');
}

function appendPath(d, stroke, id, fill, parent_element) {
    var path = document.createElementNS(svgNS, 'path');
    path.setAttribute('stroke', stroke);
    path.setAttribute('stroke-width', strokeWidth);
    path.setAttribute('fill', fill);
    path.setAttribute('d', d);

    if (id) {
        path.setAttribute('id', id);
    }

    parent_element.appendChild(path);
}

function stroke(person) {
    return person.gender
        ? person.dead ? '#85e3ff' : '#afcbff'
        : person.dead ? '#ffabab' : '#ffc9de';
}

function createArcs(angles, innerRadius, outerRadius, person) {
    var color = stroke(person);
    var center = svgCenter;

    var both = describeArcs(center, innerRadius, outerRadius, angles);

    var inner = describeArc(center, innerRadius, angles.start, angles.end);
    var outer = describeArc(center, outerRadius, angles.start, angles.end);

    var innerStart = polarToCartesian(center, innerRadius, angles.start);
    var outerStart = polarToCartesian(center, outerRadius, angles.start);
    var innerEnd = polarToCartesian(center, innerRadius, angles.end);
    var outerEnd = polarToCartesian(center, outerRadius, angles.end);

    var line1 = describeLine(innerStart, outerStart);
    var line2 = describeLine(innerEnd, outerEnd);

    var uniqueId = person.path.join('')

    var a = document.createElementNS(svgNS, 'a');
    a.setAttribute('href', '/tree/' + person.id);

    appendPath(both, color, 'inner' + uniqueId, color, a);
    appendPath(outer, color, 'outer' + uniqueId, 'none', a);
    appendPath(line1, color, '', 'none', a);
    appendPath(line2, color, 'side' + uniqueId, 'none', a);

    writeText(person, a);

    var svg = document.getElementById('svgcontext');
    svg.appendChild(a);
}

function getText(personId, name, yOffset, hrefId) {
    var textPath = document.createElementNS(svgNS, 'textPath');
    textPath.setAttribute('href', hrefId);
    textPath.setAttribute('text-anchor', 'middle');
    textPath.setAttribute('startOffset', '50%');
    textPath.innerHTML = name;

    var text = document.createElementNS(svgNS, 'text');
    text.setAttribute('width', '500');
    text.setAttribute('dx', 3);
    text.setAttribute('dy', yOffset);
    text.appendChild(textPath);

    return text;
}

function getNameToPrint(person) {
    var parts = person.name.split(' ');
    if (parts.length < 3) {
        return person.name;
    }
    var first = parts[0];
    var last = parts[parts.length - 1];

    var secondToLast = parts[parts.length - 2];
    if (['von', 'den', 'av'].includes(secondToLast)) {
        last = secondToLast + ' ' + last;
    }
    return {
        first: parts[0],
        last: parts[parts.length - 1],
        full: parts[0] + ' ' + parts[parts.length - 1]
    };
}

function writeText(person, parent_element) {
    var parts = person.name.split(' ');
    var first = parts[0];
    if (parts.length > 2 && !['von', 'den', 'av', 'of'].includes(parts[parts.length - 2]) && person.path.length <= doubleFirstNameCutoff) {
        var second = parts[1];
        first = first + ' ' + second;
    }
    if (parts.length > 1) {
        var last = parts[parts.length - 1];
        if (parts.length > 2 && ['von', 'den', 'av', 'of'].includes(parts[parts.length - 2])) {
            last = parts[parts.length - 2] + ' ' + last;
        }
    } else {
        var last = '';
    }
    var uniqueId = person.path.join('');

    if (person.path.length <= pathLengthCutoff) {
        var text1 = getText(person.id, first, -30, '#outer' + uniqueId);
        var text2 = getText(person.id, last, -14, '#outer' + uniqueId);

        parent_element.appendChild(text1);
        parent_element.appendChild(text2);
    } else if (person.path.length <= 8) {
        var text = getText(person.id, first + ' ' + last, -3, '#side' + uniqueId);
        parent_element.appendChild(text);
    }
}

function getInnerRadius(familyPath) {
    if (familyPath.length > pathLengthCutoff) {
        var radiusForEarlier
            = innerCircleRadius
            + circleSpacing
            + pathLengthCutoff * (circleSpacing + getPersonWidth(0));
        return radiusForEarlier
            + ((familyPath.length - pathLengthCutoff - 1) * (circleSpacing + getPersonWidth(familyPath.length)));
    } else {
        return innerCircleRadius
            + circleSpacing
            + ((familyPath.length - 1) * (circleSpacing + getPersonWidth(familyPath.length)));
    }
}

function drawPerson(person) {
    var innerRadius = getInnerRadius(person.path);
    var outerRadius = innerRadius + getPersonWidth(person.path.length);
    var circlePart = 2 ** person.path.length;
    var angleForEach = 360 / circlePart;
    var startAngle = 0;
    for (var i = 0; i < person.path.length; i++) {
        if (person.path[i] == 0) {
            var circlePartNow = 2 ** (i+1);
            var angleForEachNow = 360 / circlePartNow;
            startAngle += angleForEachNow;
        }
    }
    var endAngle = startAngle + angleForEach;
    var space = person.path.length > 10 ? 0 : 2 / person.path.length;

    if (person.gender) {
        var angles = {
            start: startAngle + space,
            end: endAngle
        };
    } else {
        var angles = {
            start: startAngle,
            end: endAngle - space
        };
    }
    createArcs(angles, innerRadius, outerRadius, person);
}

function loadPeople() {
  var xhttp = new XMLHttpRequest();
  xhttp.onreadystatechange = function() {
    if (this.readyState == 4 && this.status == 200) {
      drawTree(JSON.parse(this.responseText));
    }
  };
  xhttp.open("GET", "/api/person/" + person_id, true);
  xhttp.send();
}

function writeSelf(self) {
    var a = document.createElementNS(svgNS, 'a');
    a.setAttribute('href', '/details/' + self.id);

    var circle = document.createElementNS(svgNS, 'circle');
    circle.setAttribute('cx', svgCenter.x);
    circle.setAttribute('cy', svgCenter.y);
    circle.setAttribute('r', innerCircleRadius);
    circle.setAttribute('stroke', stroke(self));
    circle.setAttribute('stroke-width', strokeWidth);
    circle.setAttribute('fill', stroke(self));
    a.appendChild(circle);

    var nameParts = self.name.split(' ');
    for (var i = 0; i < nameParts.length; i++) {
        var text = document.createElementNS(svgNS, 'text');
        text.setAttribute('x', svgCenter.x - 30);
        text.setAttribute('y', svgCenter.y - 10 + (i * 15));
        text.innerHTML = nameParts[i];
        a.appendChild(text);
    }

    var svg = document.getElementById('svgcontext');
    svg.appendChild(a);
}

function drawTree(result) {
    writeSelf(result.self);

    for (var i = 0; i < result.tree.length; i++) {
        drawPerson(result.tree[i]);
    }

    var halfHeight = window.innerHeight / 2;
    var halfWidth = window.innerWidth / 2;

    document.getElementById('viewer').scroll(
        svgCenter.x - halfWidth,
        svgCenter.y - halfHeight);
}

loadPeople();
