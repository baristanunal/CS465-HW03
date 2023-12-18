/**
 * Breather JavaScript File
 * CS465 HW#03: Rendering Breather Surfaces
 * Bilkent University
 * FALL 2023-2024
 *
 * @author  Mert Ünlü & Barış Tan Ünal
 * @version 1.1
 * @since   14-12-2023
 */

// Constant values of shader modes
const WIREFRAME = 0;
const PHONG = 1;
const GOURAUD = 2;

// WebGL
var gl;
var program;
var canvas;

// Global Matrices
var modelViewMatrix;
var modelViewMatrixLoc;
var projectionMatrix;
var projectionMatrixLoc;
var indexBuffer;

// Global variables
var shaderMode = WIREFRAME;
var isCameraMoving = false;

// Camera variables
var fov = 15;
var eyeX = 0;
var eyeY = 5;
var eyeZ = -10;

// Shader arrays for Breather
var vertices = [];
var indices = [];
var normals = [];
var loopSize = 0;

// Parameters
var aa = 0;
var u = 0;
var v = 0;
var du = 0;
var dv = 0;

/***************************************************
   Init function of window
 ****************************************************/
window.onload = function init() {
  canvas = document.getElementById("gl-canvas");
  gl = WebGLUtils.setupWebGL(canvas);
  if (!gl) alert("WebGL isn't available");

  // Load shaders and initialize attribute buffers
  program = initShaders(gl, "vertex-shader", "fragment-shader");
  gl.useProgram(program);

  // Draggable UI Elements
  dragElement(document.getElementById("UISettings"));

  // Configure WebGL
  gl.viewport(0, 0, canvas.width, canvas.width);
  gl.clearColor(0.0, 0.0, 0.0, 1.0);
  gl.enable(gl.DEPTH_TEST);

  // Creating projection and mv matrices
  projectionMatrix = perspective(fov, 1, 0.02, 100);
  modelViewMatrix = lookAt(
    vec3(eyeX, eyeY, eyeZ),
    vec3(0, 0, 0),
    vec3(0, 1, 0)
  );

  // Sending matrices to shader
  gl.uniformMatrix4fv(
    gl.getUniformLocation(program, "modelViewMatrix"),
    false,
    flatten(modelViewMatrix)
  );
  gl.uniformMatrix4fv(
    gl.getUniformLocation(program, "projectionMatrix"),
    false,
    flatten(projectionMatrix)
  );

  modelViewMatrixLoc = gl.getUniformLocation(program, "modelViewMatrix");
  projectionMatrixLoc = gl.getUniformLocation(program, "projectionMatrix");

  generateBreather();
  camera();
  radios();
  sliders();
  render();
};

/***************************************************
   Render Function
 ****************************************************/
function render() {
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  projectionMatrix = perspective(fov, 1, 0.02, 100);
  modelViewMatrix = lookAt(
    vec3(eyeX, eyeY, eyeZ),
    vec3(0, 0, 0),
    vec3(0, 1, 0)
  );

  gl.uniformMatrix4fv(
    gl.getUniformLocation(program, "modelViewMatrix"),
    false,
    flatten(modelViewMatrix)
  );
  gl.uniformMatrix4fv(
    gl.getUniformLocation(program, "projectionMatrix"),
    false,
    flatten(projectionMatrix)
  );

  modelViewMatrixLoc = gl.getUniformLocation(program, "modelViewMatrix");
  projectionMatrixLoc = gl.getUniformLocation(program, "projectionMatrix");

  drawObject();

  requestAnimFrame(render);
}

function generateBreather() {
  generateBreatherVertices();
  generateBreatherNormals();
  generateBreatherIndices();
}

function generateHyperboloid() {
  generateHyperboloidVertices();
  generateHyperboloidNormals();
  generateHyperboloidIndices();
}

function drawObject() {
  processBuffers(vec4(0.0, 0.0, 0.0, 1.0), vertices, normals, indices);

  if (shaderMode === WIREFRAME) {
    gl.drawElements(
      gl.LINE_STRIP,
      indices.length,
      gl.UNSIGNED_SHORT,
      indexBuffer
    );
  } else if (shaderMode === PHONG) {
    gl.drawElements(
      gl.TRIANGLE_STRIP,
      indices.length,
      gl.UNSIGNED_SHORT,
      indexBuffer
    );
  } else {
    gl.drawElements(
      gl.TRIANGLE_STRIP,
      indices.length,
      gl.UNSIGNED_SHORT,
      indexBuffer
    );
  }
}

/***************************************************
   Breather Vertex Generator
 ****************************************************/
function generateBreatherVertices() {
  verticesE = [];
  let wsqr = 1 - aa * aa;
  let w = Math.sqrt(wsqr);
  let denom = aa * (Math.pow(w * Math.cosh(aa * u), 2) + Math.pow(aa * Math.sin(w * v), 2)); // prettier-ignore

  loopSize = 0;
  for (var u = -0.5; u < 0.5; u += 0.01) {
    for (var v = -0.5; v < 0.5; v += 0.01) {
      var x = -u + (2 * wsqr * Math.cosh(aa * u) * Math.sinh(aa * u)) / denom;
      var y = 2 * w * cosh(aa * u) * (-(w * cos(v) * cos(w * v)) - (sin(v) * sin(w * v))) / denom; // prettier-ignore
      var z = 2 * w * cosh(aa * u) * (-(w * sin(v) * cos(w * v)) + (cos(v) * sin(w * v))) / denom; // prettier-ignore

      verticesE.push(vec4(x, y, z, 1));
    }
    loopSize++;
  }
}

/***************************************************
   Breather Normal Generator
 ****************************************************/
function generateBreatherNormals() {
  normals = [];

  // Calculate the cross product of the partial derivatives with respect to u and v per vertex
  for (var u = -0.5; u < 0.5; u += 0.01) {
    for (var v = -0.5; v < 0.5; v += 0.01) {
      var x =
        (2 * aa * Math.cosh(aa * u) * Math.sinh(aa * u)) /
        (1 - aa * aa * (Math.pow(Math.cosh(aa * u), 2) - Math.pow(Math.sin(w * v), 2))); // prettier-ignore
      var y =
        (2 * w * cosh(aa * u) * (-(w * cos(v) * cos(w * v)) - (sin(v) * sin(w * v)))) /
        (1 - aa * aa * (Math.pow(Math.cosh(aa * u), 2) - Math.pow(Math.sin(w * v), 2))); // prettier-ignore
      var z =
        (2 * w * cosh(aa * u) * (-(w * sin(v) * cos(w * v)) + (cos(v) * sin(w * v)))) /
        (1 - aa * aa * (Math.pow(Math.cosh(aa * u), 2) - Math.pow(Math.sin(w * v), 2))); // prettier-ignore

      normals.push(vec4(x, y, z, 0));
    }
  }
}

/***************************************************
   Breather Index Generator
 ****************************************************/
function generateBreatherIndices() {
  indices = [];

  for (var i = 0; i < loopSize - 1; i++) {
    for (var j = 0; j < loopSize; j++) {
      indices.push(i * loopSize + j);
      indices.push((i + 1) * loopSize + j);
    }
  }
}

var theta = 0;
var phi = 0;
var prevX;
var prevY;
var prevTheta = 0;
var prevPhi = 0;

/***************************************************
   Camera movement function 
   which decides object rotation
 ****************************************************/
function cameraMovement(event) {
  var curX = (2 * event.clientX) / canvas.width - 1;
  var curY = (2 * (canvas.height - event.clientY)) / canvas.height - 1;
  theta = prevTheta + ((curY - prevY) * Math.PI) / 20;
  phi = prevPhi - ((curX - prevX) * Math.PI) / 20;

  eyeX = eyeX;
  eyeY = eyeY * Math.cos(theta) - eyeZ * Math.sin(theta);
  eyeZ = eyeY * Math.sin(theta) + eyeZ * Math.cos(theta);

  eyeX = eyeX * Math.cos(phi) + eyeZ * Math.sin(phi);
  eyeY = eyeY;
  eyeZ = -eyeX * Math.sin(phi) + eyeZ * Math.cos(phi);

  var normalizedEye = normalize(vec3(eyeX, eyeY, eyeZ));
  eyeX = 11 * normalizedEye[0];
  eyeY = 11 * normalizedEye[1];
  eyeZ = 11 * normalizedEye[2];
}

/***************************************************
   Camera listeners
 ****************************************************/
function camera() {
  canvas.onmousedown = function (event) {
    prevX = (2 * event.clientX) / canvas.width - 1;
    prevY = (2 * (canvas.height - event.clientY)) / canvas.height - 1;
    isCameraMoving = true;
    canvas.style.cursor = "grabbing";
  };

  canvas.onmouseup = function (event) {
    isCameraMoving = false;
    prevTheta = theta;
    prevPhi = phi;
    canvas.style.cursor = "grab";
  };

  canvas.onmousemove = function (event) {
    if (isCameraMoving) {
      cameraMovement(event);
      canvas.style.cursor = "grabbing";
    } else {
      canvas.style.cursor = "grab";
    }
  };

  canvas.onwheel = function (event) {
    wheel = event.wheelDelta / 240;
    fov = fov - wheel;
  };
}

/***************************************************
   Radio Button Listeners
 ****************************************************/
function radios() {
  document.getElementById("Wireframe").onchange = function () {
    shaderMode = WIREFRAME;
  };

  document.getElementById("Phong").onchange = function () {
    shaderMode = PHONG;
  };

  document.getElementById("Gouraud").onchange = function () {
    shaderMode = GOURAUD;
  };
}

/***************************************************
   Slider Listeners
 ****************************************************/
function sliders() {
  document.getElementById("aaSlider").oninput = function () {
    var sliderValue = event.srcElement.value;
    document.getElementById("aaText").value = sliderValue;
    aa = sliderValue;
    generateBreather(aa, u, v, du, dv);
  };

  document.getElementById("uSlider").oninput = function () {
    var sliderValue = event.srcElement.value;
    document.getElementById("uText").value = sliderValue;
    u = sliderValue;
    generateBreather(aa, u, v, du, dv);
  };

  document.getElementById("vSlider").oninput = function () {
    var sliderValue = event.srcElement.value;
    document.getElementById("vText").value = sliderValue;
    v = sliderValue;
    generateBreather(aa, u, v, du, dv);
  };

  document.getElementById("duSlider").oninput = function () {
    var sliderValue = event.srcElement.value;
    document.getElementById("duText").value = sliderValue;
    du = sliderValue;
    generateBreather(aa, u, v, du, dv);
  };

  document.getElementById("dvSlider").oninput = function () {
    var sliderValue = event.srcElement.value;
    document.getElementById("dvText").value = sliderValue;
    dv = sliderValue;
    generateBreather(aa, u, v, du, dv);
  };
}

/***************************************************
   Vertex buffers with colors
 ****************************************************/
function processBuffers(color, vertices, normals, indices) {
  var colors = [];

  // Create color array as much as vertices length
  for (var i = 0; i < vertices.length; i++) colors.push(color);

  // Load the color data into the GPU
  var cBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, cBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, flatten(colors), gl.STATIC_DRAW);
  // Associate out vertex color variables with our color buffer
  var vColor = gl.getAttribLocation(program, "vColor");
  gl.vertexAttribPointer(vColor, 4, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(vColor);

  // Load the vertex data into the GPU
  var vBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, flatten(vertices), gl.STATIC_DRAW);
  // Associate out shader variables with our data buffer
  var vPosition = gl.getAttribLocation(program, "vPosition");
  gl.vertexAttribPointer(vPosition, 4, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(vPosition);

  // Load the normal vector data into the GPU
  var nBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, nBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, flatten(normals), gl.STATIC_DRAW);
  // Associate out shader variables with our data buffer
  var vNormal = gl.getAttribLocation(program, "vNormal");
  gl.vertexAttribPointer(vNormal, 4, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(vNormal);

  indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint16Array(indices),
    gl.STATIC_DRAW
  );
}

/*******************************************************************
   Draggable UI Elements (Not modified)
 
   Taken from https://www.w3schools.com/howto/howto_js_draggable.asp
 ********************************************************************/
function dragElement(elmnt) {
  var pos1 = 0,
    pos2 = 0,
    pos3 = 0,
    pos4 = 0;
  if (document.getElementById(elmnt.id + "Header")) {
    // if present, the header is where you move the DIV from:
    document.getElementById(elmnt.id + "Header").onmousedown = dragMouseDown;
  } else {
    // otherwise, move the DIV from anywhere inside the DIV:
    elmnt.onmousedown = dragMouseDown;
  }

  function dragMouseDown(e) {
    e = e || window.event;
    e.preventDefault();
    // get the mouse cursor position at startup:
    pos3 = e.clientX;
    pos4 = e.clientY;
    document.onmouseup = closeDragElement;
    // call a function whenever the cursor moves:
    document.onmousemove = elementDrag;
  }

  function elementDrag(e) {
    e = e || window.event;
    e.preventDefault();
    // calculate the new cursor position:
    pos1 = pos3 - e.clientX;
    pos2 = pos4 - e.clientY;
    pos3 = e.clientX;
    pos4 = e.clientY;
    // set the element's new position:
    elmnt.style.top = elmnt.offsetTop - pos2 + "px";
    elmnt.style.left = elmnt.offsetLeft - pos1 + "px";
  }

  function closeDragElement() {
    // stop moving when mouse button is released:
    document.onmouseup = null;
    document.onmousemove = null;
  }
}
