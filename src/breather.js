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

var program;
var canvas;
var gl;

// camera vars
var eyeX = 0;
var eyeY = 10;
var eyeZ = -1;
var fov = 100;

var modelViewMatrix;
var isCameraMoving = false;
var modelViewMatrixLoc;
var indexBuffer;
var projectionMatrix;
var shaderMode = 0;
var projectionMatrixLoc;

// vars
let aa = 0.5;
let du = 0.5;
let dv = 0.5;
let rangeU = 15;
let rangeV = 20;

// shader arr
var verticesE = [];
var normalsE = [];
var indicesE = [];
var loopSizeE = 0;

// light -- material
var materialAmbient = vec4(1.0, 0.0, 1.0, 1.0);
var materialSpecular = vec4(1.0, 0.8, 0.0, 1.0);
var materialShininess = 100.0;
var materialDiffuse = vec4(1.0, 0.8, 0.0, 1.0);
var lightPosition = vec4(1.0, 1.0, 1.0, 0.0);
var lightSpecular = vec4(1.0, 1.0, 1.0, 1.0);
var lightDiffuse = vec4(1.0, 1.0, 1.0, 1.0);
var lightAmbient = vec4(0.2, 0.2, 0.2, 1.0);

// Mapping Variables
var texture1, texture2;
var t1, t2;
var numVertices = 36;
var texSize = 64;
var image1 = new Array();
for (var i = 0; i < texSize; i++) image1[i] = new Array();
for (var i = 0; i < texSize; i++)
  for (var j = 0; j < texSize; j++) image1[i][j] = new Float32Array(4);
for (var i = 0; i < texSize; i++)
  for (var j = 0; j < texSize; j++) {
    var c = ((i & 0x8) == 0) ^ ((j & 0x8) == 0);
    image1[i][j] = [c, c, c, 1];
  }

var image2 = new Uint8Array(4 * texSize * texSize);
for (var i = 0; i < texSize; i++)
  for (var j = 0; j < texSize; j++)
    for (var k = 0; k < 4; k++)
      image2[4 * texSize * i + 4 * j + k] = 255 * image1[i][j][k];

/*
  Function name: configureCubeMap
  Explanation: This function configures the texture map.
*/
function configureCubeMap() {
  cubeMap = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, cubeMap);

  gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X, 0, gl.RGBA, texSize, texSize, 0, gl.RGBA, gl.UNSIGNED_BYTE, image2); // prettier-ignore
  gl.texImage2D(gl.TEXTURE_CUBE_MAP_NEGATIVE_X, 0, gl.RGBA, texSize, texSize, 0, gl.RGBA, gl.UNSIGNED_BYTE, image2); // prettier-ignore
  gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_Y, 0, gl.RGBA, texSize, texSize, 0, gl.RGBA, gl.UNSIGNED_BYTE, image2); // prettier-ignore
  gl.texImage2D(gl.TEXTURE_CUBE_MAP_NEGATIVE_Y, 0, gl.RGBA, texSize, texSize, 0, gl.RGBA, gl.UNSIGNED_BYTE, image2); // prettier-ignore
  gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_Z, 0, gl.RGBA, texSize, texSize, 0, gl.RGBA, gl.UNSIGNED_BYTE, image2); // prettier-ignore
  gl.texImage2D(gl.TEXTURE_CUBE_MAP_NEGATIVE_Z, 0, gl.RGBA, texSize, texSize, 0, gl.RGBA, gl.UNSIGNED_BYTE, image2); // prettier-ignore

  gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.NEAREST); // prettier-ignore
  gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.NEAREST); // prettier-ignore
}

/*
  Function Name: init()
  Explanation: This function initializes the webGL variables and other martices.
*/
window.onload = function init() {
  // Set up the canvas
  setupCanvas();

  // Initialize WebGL
  initializeWebGL();

  // Load shaders and initialize buffers
  setupShaders();

  // Set up the viewport and background color
  setViewport();

  // Set up projection and model-view matrices
  setupMatrices();

  // Set up camera controls
  setupCamera();

  // Generate the initial breather surface
  generateBreatherSurface();

  // Set up sliders for user interaction
  setupSlider(
    "slide-u",
    "rangeU",
    "text-du",
    "rangeU",
    "generateBreatherSurface",
    "rangeU"
  );
  setupSlider(
    "slide-v",
    "rangeV",
    "text-dv",
    "rangeV",
    "generateBreatherSurface",
    "rangeV"
  );
  setupSlider(
    "slide-du",
    "text-du",
    null,
    null,
    "generateBreatherSurface",
    "du"
  );
  setupSlider(
    "slide-dv",
    "text-dv",
    null,
    null,
    "generateBreatherSurface",
    "dv"
  );
  setupSlider(
    "slide-aa",
    "text-aa",
    null,
    null,
    "generateBreatherSurface",
    "aa"
  );

  // Set up checkboxes for shader selection
  setupCheckbox("Wireframe", "shaderType", 0, "generateBreatherSurface");
  setupCheckbox("Phong", "shaderType", 1, "generateBreatherSurface");
  setupCheckbox("Gouraud", "shaderType", 2, "generateBreatherSurface");

  // Set shader uniform variables
  setShaderUniforms();

  // Start rendering loop
  render();
};

// Helper Functions with Comments

function setupCanvas() {
  // Get the canvas element
  canvas = document.getElementById("gl-canvas");
}

function initializeWebGL() {
  // Initialize WebGL context
  gl = WebGLUtils.setupWebGL(canvas);
  if (!gl) {
    alert("WebGL isn't available");
  }
}

function setupShaders() {
  // Load shaders and use the program
  program = initShaders(gl, "vertex-shader", "fragment-shader");
  gl.useProgram(program);
}

function setViewport() {
  // Set up the viewport and clear color
  gl.viewport(0, 0, canvas.width, canvas.width);
  gl.clearColor(0.5, 0.6, 0.7, 1.0);
  gl.enable(gl.DEPTH_TEST);
}

function setupMatrices() {
  // Set up projection and model-view matrices
  projectionMatrix = perspective(fov, 1, 0.02, 100);
  modelViewMatrix = lookAt(
    vec3(eyeX, eyeY, eyeZ),
    vec3(0, 0, 0),
    vec3(0, 1, 0)
  );

  // Pass matrices to shaders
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

  // Set matrix locations
  projectionMatrixLoc = gl.getUniformLocation(program, "projectionMatrix");
  modelViewMatrixLoc = gl.getUniformLocation(program, "modelViewMatrix");
}

function setupCamera() {
  // Set up camera controls
  func_camera();
}

function generateBreatherSurface() {
  // Generate breather surface based on user input
  generateBreatherVertices();
  generateBreatherIndices();
  generateBreatherNormals();
}

function setupSlider(
  sliderId,
  rangeId,
  textId,
  textValueId,
  callback,
  variable
) {
  // Set up sliders for user interaction
  document.getElementById(sliderId).oninput = function () {
    var sliderValue = event.srcElement.value;
    if (rangeId) document.getElementById(rangeId).value = sliderValue;
    if (textId) document.getElementById(textId).value = sliderValue;
    if (textValueId) window[textValueId] = parseFloat(sliderValue);
    if (callback) window[callback]();
  };
}

function setupCheckbox(checkboxId, uniformName, value, callback) {
  // Set up checkboxes for shader selection
  document.getElementById(checkboxId).onchange = function () {
    window[uniformName] = value;
    gl.uniform1i(gl.getUniformLocation(program, uniformName), value);
    if (callback) window[callback]();
  };
}

function setShaderUniforms() {
  // Set shader uniform variables
  var ambientProduct = mult(lightAmbient, materialAmbient);
  var specularProduct = mult(lightSpecular, materialSpecular);
  var diffuseProduct = mult(lightDiffuse, materialDiffuse);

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

function drawObject() {
  processBuffers(vec4(0.0, 0.0, 0.0, 1.0), verticesE, normalsE, indicesE);

  if (shaderMode === 0) {
    gl.drawElements(
      gl.LINE_STRIP,
      indicesE.length,
      gl.UNSIGNED_SHORT,
      indexBuffer
    );
  } else if (shaderMode === 1) {
    gl.drawElements(
      gl.TRIANGLE_STRIP,
      indicesE.length,
      gl.UNSIGNED_SHORT,
      indexBuffer
    );
  } else {
    gl.drawElements(
      gl.TRIANGLE_STRIP,
      indicesE.length,
      gl.UNSIGNED_SHORT,
      indexBuffer
    );
  }
}

function generateBreatherVertices() {
  console.log("rangeV: ", rangeV);
  console.log("dv: ", dv);
  console.log("du: ", du);
  console.log("rangeU", rangeU);
  verticesE = [];

  loopSizeE = 0;

  for (var u = -rangeU; u < rangeU; u += du) {
    for (var v = -rangeV; v < rangeV; v += dv) {
      var w = Math.sqrt(1 - aa * aa);
      var denominator =
        aa *
        (Math.pow(w * Math.cosh(aa * u), 2) +
          Math.pow(aa * Math.sin(w * v), 2));
      var x =
        -u +
        (2 * Math.pow(w, 2) * Math.cosh(aa * u) * Math.sinh(aa * u)) /
          denominator;
      var y =
        (2 *
          w *
          Math.cosh(aa * u) *
          (-(w * Math.cos(v) * Math.cos(w * v)) -
            Math.sin(v) * Math.sin(w * v))) /
        denominator;
      var z =
        (2 *
          w *
          Math.cosh(aa * u) *
          (-(w * Math.sin(v) * Math.cos(w * v)) +
            Math.cos(v) * Math.sin(w * v))) /
        denominator;

      verticesE.push(vec4(x, y, z, 1));
    }
    loopSizeE++;
  }
}
function generateBreatherNormals() {
  normalsE = [];
  for (var i = 0; i < loopSizeE - 1; i++) {
    for (var j = 0; j < loopSizeE - 1; j++) {
      // Indices of the current quad
      var idx0 = i * loopSizeE + j;
      var idx1 = idx0 + 1;
      var idx2 = (i + 1) * loopSizeE + j;
      var idx3 = idx2 + 1;

      // Vertices of the current quad
      var v0 = verticesE[idx0];
      var v1 = verticesE[idx1];
      var v2 = verticesE[idx2];
      var v3 = verticesE[idx3];

      // Calculate tangent vectors with respect to u and v
      var tangentU = subtract(v1, v0);
      var tangentV = subtract(v2, v0);

      // Calculate normal using cross product
      var normal = normalize(cross(tangentU, tangentV));

      // Assign the same normal to each vertex of the quad
      normalsE.push(normal, normal, normal, normal);
    }
  }
}

function generateBreatherSurface() {
  generateBreatherVertices();
  generateBreatherIndices();
  generateBreatherNormals();
}

function generateBreatherIndices() {
  indicesE = [];

  for (var i = 0; i < loopSizeE - 1; i++) {
    for (var j = 0; j < loopSizeE; j++) {
      indicesE.push(i * loopSizeE + j);
      indicesE.push((i + 1) * loopSizeE + j);
    }
  }
}

var prevPhi = 0;
var phi = 0;
var theta = 0;
var prevX;
var prevTheta = 0;
var prevY;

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

function cameraMovement(event) {
  console.log("event.clientX: " + event.clientX);
  console.log("event.clientY: " + event.clientY);

  var curX = (2 * event.clientX) / canvas.width - 1;
  var curY = (2 * (canvas.height - event.clientY)) / canvas.height - 1;

  theta = prevTheta + ((curY - prevY) * Math.PI) / 20;
  phi = prevPhi - ((curX - prevX) * Math.PI) / 20;

  console.log("theta: " + theta);
  console.log("phi: " + phi);

  eyeZ = eyeY * Math.sin(theta) + eyeZ * Math.cos(theta);
  eyeY = eyeY * Math.cos(theta) - eyeZ * Math.sin(theta);
  eyeX = eyeX;

  eyeZ = -eyeX * Math.sin(phi) + eyeZ * Math.cos(phi);
  eyeY = eyeY;
  eyeX = eyeX * Math.cos(phi) + eyeZ * Math.sin(phi);

  var normalizedEye = normalize(vec3(eyeX, eyeY, eyeZ));
  eyeZ = 11 * normalizedEye[2];
  eyeY = 11 * normalizedEye[1];
  eyeX = 11 * normalizedEye[0];

  console.log("eyeX: " + eyeX);
  console.log("eyeY: " + eyeY);
  console.log("eyeZ: " + eyeZ);
}

function func_camera() {
  canvas.onmousedown = function (event) {
    console.log("mousedown");
    console.log("event.clientX: " + event.clientX);
    console.log("event.clientY: " + event.clientY);

    prevX = (2 * event.clientX) / canvas.width - 1;
    prevY = (2 * (canvas.height - event.clientY)) / canvas.height - 1;
    isCameraMoving = true;

    console.log("grabbing...");
    canvas.style.cursor = "grabbing";
  };

  canvas.onmouseup = function (event) {
    console.log("mouseup");
    console.log("event.clientX: " + event.clientX);
    console.log("event.clientY: " + event.clientY);

    isCameraMoving = false;
    prevTheta = theta;
    prevPhi = phi;

    console.log("grab...");
    canvas.style.cursor = "grab";
  };

  canvas.onmousemove = function (event) {
    console.log("mousemove");
    if (isCameraMoving) {
      cameraMovement(event);
      canvas.style.cursor = "grabbing";
      console.log("grabbing...");
    } else {
      canvas.style.cursor = "grab";
      console.log("grab...");
    }
  };

  canvas.onwheel = function (event) {
    wheel = event.wheelDelta / 240;
    fov = fov - wheel;
  };
}

function dragElement(elmnt) {
  var pos1 = 0,
    pos2 = 0,
    pos3 = 0,
    pos4 = 0;
  if (document.getElementById(elmnt.id + "Header")) {
    document.getElementById(elmnt.id + "Header").onmousedown = dragMouseDown;
  } else {
    elmnt.onmousedown = dragMouseDown;
  }

  function dragMouseDown(e) {
    e = e || window.event;
    e.preventDefault();

    pos3 = e.clientX;
    pos4 = e.clientY;
    document.onmouseup = closeDragElement;

    document.onmousemove = elementDrag;
  }

  function elementDrag(e) {
    e = e || window.event;
    e.preventDefault();

    pos1 = pos3 - e.clientX;
    pos2 = pos4 - e.clientY;
    pos3 = e.clientX;
    pos4 = e.clientY;

    elmnt.style.top = elmnt.offsetTop - pos2 + "px";
    elmnt.style.left = elmnt.offsetLeft - pos1 + "px";
  }

  function closeDragElement() {
    // stop moving when mouse button is released:
    document.onmouseup = null;
    document.onmousemove = null;
  }
}
