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

// Program Variables
var gl;
var program;
var canvas;

// Viewing Varaibles
var modelViewMatrix;
var modelViewMatrixLoc;
var projectionMatrix;
var projectionMatrixLoc;
var indexBuffer;

// Lighting Variables
var lightPosition = vec4(1.0, 1.0, 1.0, 0.0);
var lightAmbient = vec4(0.2, 0.2, 0.2, 1.0);
var lightDiffuse = vec4(1.0, 1.0, 1.0, 1.0);
var lightSpecular = vec4(1.0, 1.0, 1.0, 1.0);

var materialAmbient = vec4(1.0, 0.0, 1.0, 1.0);
var materialDiffuse = vec4(1.0, 0.8, 0.0, 1.0);
var materialSpecular = vec4(1.0, 0.8, 0.0, 1.0);
var materialShininess = 100.0;

// Shader Variables
var vertices = [];
var indices = [];
var normals = [];
var indexRange = 0;
var shaderMode = 0; // 0: Wireframe, 1: Phong, 2: Gouraud

// Camera Variables
var fov = 100;
var eyeX = 0;
var eyeY = 10;
var eyeZ = -1;
var isCameraMoving = false;

// Breather Variables
let uRange = 14;
let vRange = 30;
let du = 0.5;
let dv = 0.5;
let aa = 0.5;

// ---------------------------------------------------
// Initialization Functions
// ---------------------------------------------------

function setupWebGL() {
  canvas = document.getElementById("gl-canvas");
  gl = WebGLUtils.setupWebGL(canvas);
  if (!gl) alert("WebGL isn't available");
}

function initializeShaders() {
  program = initShaders(gl, "vertex-shader", "fragment-shader");
  gl.useProgram(program);
}

function configureWebGL() {
  gl.viewport(0, 0, canvas.width, canvas.width);
  gl.clearColor(0.0, 0.0, 0.0, 1.0);
  gl.enable(gl.DEPTH_TEST);
}

function createProjectionAndViewMatrices() {
  projectionMatrix = perspective(fov, 1, 0.02, 100);
  modelViewMatrix = lookAt(
    vec3(eyeX, eyeY, eyeZ),
    vec3(0, 0, 0),
    vec3(0, 1, 0)
  );

  gl.uniformMatrix4fv(modelViewMatrixLoc, false, flatten(modelViewMatrix));
  gl.uniformMatrix4fv(projectionMatrixLoc, false, flatten(projectionMatrix));
}

function setupShaderOptions() {
  setupShaderMode("Wireframe", 0);
  setupShaderMode("Phong", 1);
  setupShaderMode("Gouraud", 2);
}

function setupSliders() {
  setupSlider("uSlider", "uRange", "uRange");
  setupSlider("vSlider", "vRange", "vRange");
  setupSlider("dUSlider", "duText", "du");
  setupSlider("dVSlider", "dvText", "dv");
  setupSlider("aaSlider", "aaText", "aa");
}

function setUniformsAndRender() {
  setShaderUniforms();
  render();
}

/*
  Function Name: init()
  Explanation: This function initializes the webGL variables and other martices.
*/
window.onload = function init() {
  setupWebGL();
  initializeShaders();

  // Load shaders and initialize attribute buffers
  gl.useProgram(program);

  // Draggable UI Elements
  dragElement(document.getElementById("UISettings"));

  configureWebGL();
  createProjectionAndViewMatrices();

  modelViewMatrixLoc = gl.getUniformLocation(program, "modelViewMatrix");
  projectionMatrixLoc = gl.getUniformLocation(program, "projectionMatrix");

  generateBreatherSurface();
  camera();

  setupShaderOptions();
  setupSliders();

  setUniformsAndRender();
};

/*
  Function Name: render()
  Explanation: This function renders the breather surface.
*/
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

/*
  Function Name: generateBreatherSurface()
  Explanation: This function generates the breather surface.
*/
function generateBreatherSurface() {
  generateBreatherVertices();
  generateBreatherIndices();
  generateBreatherNormals();
}

/*
  Function Name: drawObject()
  Explanation: This function draws the breather surface.
*/
function drawObject() {
  processBuffers(vec4(0.0, 0.0, 0.0, 1.0), vertices, normals, indices);

  if (shaderMode === 0) {
    gl.drawElements(
      gl.LINE_STRIP,
      indices.length,
      gl.UNSIGNED_SHORT,
      indexBuffer
    );
  } else if (shaderMode === 1) {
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

/*
  Function Name: generateBreatherVertices()
  Explanation: Breather Vertex Generator
  wsqr := 1 - aa * aa;
  w := sqrt(wsqr);
  denom := aa * (sqr(w * cosh(aa * u)) + sqr(aa * sin(w * v)))

  x = -u + (2 * wsqr * cosh(aa * u) * sinh(aa * u) / denom)
  y = 2 * w * cosh(aa * u) * (-(w * cos(v) * cos(w * v)) - (sin(v) * sin(w * v))) / denom
  z = 2 * w * cosh(aa * u) * (-(w * sin(v) * cos(w * v)) + (cos(v) * sin(w * v))) / denom
*/
function generateBreatherVertices() {
  vertices = [];

  indexRange = 0;

  console.log("du: ", du);
  console.log("dv: ", dv);
  console.log("uRange", uRange);
  console.log("vRange: ", vRange);

  var w = Math.sqrt(1 - aa * aa);

  for (var u = -uRange; u < uRange; u = u + du) {
    for (var v = -vRange; v < vRange; v = v + dv) {
      var denom =
        aa *
        (Math.pow(w * Math.cosh(aa * u), 2) +
          Math.pow(aa * Math.sin(w * v), 2));
      var x =
        -u +
        (2 * Math.pow(w, 2) * Math.cosh(aa * u) * Math.sinh(aa * u)) / denom;
      var y =
        (2 *
          w *
          Math.cosh(aa * u) *
          (-(w * Math.cos(v) * Math.cos(w * v)) -
            Math.sin(v) * Math.sin(w * v))) /
        denom;
      var z =
        (2 *
          w *
          Math.cosh(aa * u) *
          (-(w * Math.sin(v) * Math.cos(w * v)) +
            Math.cos(v) * Math.sin(w * v))) /
        denom;

      vertices.push(vec4(x, y, z, 1));
    }
    indexRange++;
  }
}

/*
  Function Name: generateBreatherNormals()
  Explanation: This function generates the normals of the breather surface.
  Calculating normals using cross product of the partial derivatives 
  of x, y, and z with respect to u and v.
*/
function generateBreatherNormals() {
  normals = [];

  // Cross product of two vectors
  function cross(a, b) {
    return vec4(
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
      0.0
    );
  }

  // In a loop, calculate the normal of each quad
  for (var i = 0; i < indexRange - 1; i++) {
    for (var j = 0; j < indexRange - 1; j++) {
      var index0 = i * indexRange + j;
      var index1 = index0 + 1;
      var index2 = (i + 1) * indexRange + j;

      // Get the vertices of the quad
      var vertex0 = vertices[index0];
      var vertex1 = vertices[index1];
      var vertex2 = vertices[index2];

      // Calculate the vectors of the quad
      var vector0 = subtract(vertex1, vertex0);
      var vector1 = subtract(vertex2, vertex0);

      // Calculate the normal vector of the quad
      var normalVector = normalize(cross(vector0, vector1));

      // Push the normal vector to the normals array
      normals.push(normalVector, normalVector, normalVector, normalVector);
    }
  }
}

/*
  Function Name: generateBreatherIndices()
  Explanation: This function generates the indices of the breather surface.
*/
function generateBreatherIndices() {
  indices = [];

  for (var i = 0; i < indexRange - 1; i++) {
    for (var j = 0; j < indexRange; j++) {
      indices.push(i * indexRange + j);
      indices.push((i + 1) * indexRange + j);
    }
  }
}

var theta = 0;
var phi = 0;
var prevX;
var prevY;
var prevTheta = 0;
var prevPhi = 0;

// Set light and material properties as shader uniforms
function setShaderUniforms() {
  var ambientProduct = mult(lightAmbient, materialAmbient);
  var diffuseProduct = mult(lightDiffuse, materialDiffuse);
  var specularProduct = mult(lightSpecular, materialSpecular);

  gl.uniform4fv(
    gl.getUniformLocation(program, "lightPosition"),
    flatten(lightPosition)
  );
  gl.uniform4fv(
    gl.getUniformLocation(program, "ambientProduct"),
    flatten(ambientProduct)
  );
  gl.uniform4fv(
    gl.getUniformLocation(program, "diffuseProduct"),
    flatten(diffuseProduct)
  );
  gl.uniform4fv(
    gl.getUniformLocation(program, "specularProduct"),
    flatten(specularProduct)
  );
  gl.uniform1f(
    gl.getUniformLocation(program, "materialShininess"),
    materialShininess
  );
}

function setShaderType() {
  gl.uniform1i(gl.getUniformLocation(program, "shaderType"), shaderMode);
}

function setupShaderMode(id, mode) {
  document.getElementById(id).onchange = function () {
    shaderMode = mode;
    setShaderType();
    generateBreatherSurface();
  };
}

function setupSlider(id, rangeId, variable) {
  document.getElementById(id).oninput = function () {
    var sliderValue = event.srcElement.value;
    document.getElementById(rangeId).value = sliderValue;
    switch (variable) {
      case "uRange":
        uRange = parseFloat(sliderValue);
        break;
      case "vRange":
        vRange = parseFloat(sliderValue);
        break;
      case "du":
        du = parseFloat(sliderValue);
        break;
      case "dv":
        dv = parseFloat(sliderValue);
        break;
      case "aa":
        aa = parseFloat(sliderValue);
        break;
      case "lightPositionX":
        lightPosition[0] = parseFloat(sliderValue);
        break;
      case "lightPositionY":
        lightPosition[1] = parseFloat(sliderValue);
        break;
      case "lightPositionZ":
        lightPosition[2] = parseFloat(sliderValue);
        break;
    }
    if (
      variable === "lightPositionX" ||
      variable === "lightPositionY" ||
      variable === "lightPositionZ"
    ) {
      setShaderUniforms();
    }
    generateBreatherSurface();
  };
}

/*
  Function Name: processBuffers()
  Explanation: This function processes the vertex, normal, and color buffers of the object.
*/
function processBuffers(color, vertices, normals, indices) {
  var colors = [];

  for (var i = 0; i < vertices.length; i++) {
    colors.push(color);
  }

  var cBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, cBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, flatten(colors), gl.STATIC_DRAW);

  var vColor = gl.getAttribLocation(program, "vColor");
  gl.vertexAttribPointer(vColor, 4, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(vColor);

  var vBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, flatten(vertices), gl.STATIC_DRAW);

  var vPosition = gl.getAttribLocation(program, "vPosition");
  gl.vertexAttribPointer(vPosition, 4, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(vPosition);

  var nBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, nBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, flatten(normals), gl.STATIC_DRAW);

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

/*
  Function Name: cameraMovement()
  Explanation: This function calculates the camera movement.
*/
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

/*
  Function Name: camera()
  Explanation: This function handles the camera movement.
*/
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
