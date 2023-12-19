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

// program vars
var program;
var canvas;
var gl;

// camera vars
var eyeX = 0;
var eyeY = 10;
var eyeZ = -1;
var fov = 100;

// viewing vars
var modelViewMatrix;
var isCameraMoving = false;
var modelViewMatrixLoc;
var indexBuffer;
var projectionMatrix;
var shaderMode = 0; // 0: Wireframe, 1: Phong, 2: Gouraud
var projectionMatrixLoc;

// breather vars
let aa = 0.5;
let du = 0.5;
let dv = 0.5;
let rangeU = 15;
let rangeV = 20;

// shader arr
var vertices = [];
var normals = [];
var indices = [];
var indexRange = 0;

// lighting vars
var materialAmbient = vec4(1.0, 0.0, 1.0, 1.0);
var materialSpecular = vec4(1.0, 0.8, 0.0, 1.0);
var materialShininess = 100.0;
var materialDiffuse = vec4(1.0, 0.8, 0.0, 1.0);
var lightPosition = vec4(1.0, 1.0, 1.0, 0.0);
var lightSpecular = vec4(1.0, 1.0, 1.0, 1.0);
var lightDiffuse = vec4(1.0, 1.0, 1.0, 1.0);
var lightAmbient = vec4(0.2, 0.2, 0.2, 1.0);

// mapping vars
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
  setupCanvas(); // Helper function to initialize the canvas and WebGL context.

  setupShaders(); // Helper function to load shaders and initialize program.

  setupViewport(); // Helper function to set the viewport, background color, and enable depth testing.

  setupMatrices(); // Helper function to initialize projection and model-view matrices.

  setupMatrixLocations(); // Helper function to set matrix uniform locations.

  func_camera(); // Helper function related to camera setup.

  generateBreatherSurface(); // Initial shape with default values.

  setupSliderEvents(); // Helper function to set up events for sliders.

  setupShaderModeEvents(); // Helper function to set up events for shader mode selection.

  setupShaderUniforms(); // Helper function to set up shader uniform variables.

  render(); // Render the scene.
};

/*
  Helper functions section
*/
function setupCanvas() {
  canvas = document.getElementById("gl-canvas");
  gl = WebGLUtils.setupWebGL(canvas);
  if (!gl) {
    alert("WebGL isn't available");
  }
}

function setupShaders() {
  program = initShaders(gl, "vertex-shader", "fragment-shader");
  gl.useProgram(program);
}

function setupViewport() {
  gl.viewport(0, 0, canvas.width, canvas.width);
  gl.clearColor(0.5, 0.6, 0.7, 1.0);
  gl.enable(gl.DEPTH_TEST);
}

function setupMatrices() {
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
}

function setupMatrixLocations() {
  projectionMatrixLoc = gl.getUniformLocation(program, "projectionMatrix");
  modelViewMatrixLoc = gl.getUniformLocation(program, "modelViewMatrix");
}

function setupSliderEvents() {
  // Event setup for U slider
  document.getElementById("slide-u").oninput = function () {
    var sliderValue = event.srcElement.value;
    document.getElementById("rangeU").value = sliderValue;
    rangeU = parseFloat(sliderValue);
    generateBreatherSurface();
  };

  // Event setup for V slider
  document.getElementById("slide-v").oninput = function () {
    var sliderValue = event.srcElement.value;
    document.getElementById("rangeV").value = sliderValue;
    rangeV = parseFloat(sliderValue);
    generateBreatherSurface();
  };

  // Event setup for du slider
  document.getElementById("slide-du").oninput = function () {
    var sliderValue = event.srcElement.value;
    document.getElementById("text-du").value = sliderValue;
    du = parseFloat(sliderValue);
    generateBreatherSurface();
  };

  // Event setup for dv slider
  document.getElementById("slide-dv").oninput = function () {
    var sliderValue = event.srcElement.value;
    document.getElementById("text-dv").value = sliderValue;
    dv = parseFloat(sliderValue);
    generateBreatherSurface();
  };

  // Event setup for aa slider
  document.getElementById("slide-aa").oninput = function () {
    var sliderValue = event.srcElement.value;
    document.getElementById("text-aa").value = sliderValue;
    aa = parseFloat(sliderValue);
    generateBreatherSurface();
  };
}

function setupShaderModeEvents() {
  // Event setup for Wireframe mode
  document.getElementById("Wireframe").onchange = function () {
    shaderMode = 0;
    gl.uniform1i(gl.getUniformLocation(program, "shaderType"), shaderMode);
    generateBreatherSurface();
  };

  // Event setup for Phong mode
  document.getElementById("Phong").onchange = function () {
    shaderMode = 1;
    gl.uniform1i(gl.getUniformLocation(program, "shaderType"), shaderMode);
    generateBreatherSurface();
  };

  // Event setup for Gouraud mode
  document.getElementById("Gouraud").onchange = function () {
    shaderMode = 2;
    gl.uniform1i(gl.getUniformLocation(program, "shaderType"), shaderMode);
    generateBreatherSurface();
  };
}

function setupShaderUniforms() {
  var ambientProduct = mult(lightAmbient, materialAmbient);
  var specularProduct = mult(lightSpecular, materialSpecular);
  var diffuseProduct = mult(lightDiffuse, materialDiffuse);

  // Set up shader uniform variables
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

/*
  Function Name: render()
  Explanation: This function renders the scene.
*/
function render() {
  // Clear color and depth buffers
  console.log("Rendering: Clearing color and depth buffers");
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  // Update projection and model-view matrices
  projectionMatrix = perspective(fov, 1, 0.02, 100);
  modelViewMatrix = lookAt(
    vec3(eyeX, eyeY, eyeZ),
    vec3(0, 0, 0),
    vec3(0, 1, 0)
  );

  // Set uniform matrices in the shader program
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

  // Get matrix uniform locations (Note: This may not be necessary to do in every frame)
  modelViewMatrixLoc = gl.getUniformLocation(program, "modelViewMatrix");
  projectionMatrixLoc = gl.getUniformLocation(program, "projectionMatrix");

  // Draw the object
  console.log("Rendering: Drawing the object");
  drawObject();

  // Request the next animation frame
  console.log("Rendering: Requesting the next animation frame");
  requestAnimFrame(render);
}

/*
  Function Name: drawObject()
  Explanation: This function draws the breather surface.
*/
function drawObject() {
  // Process buffers, setting up vertex attributes and indices
  processBuffers(vec4(0.0, 0.0, 0.0, 1.0), vertices, normals, indices);

  // Based on the selected shader mode, draw the object with appropriate draw mode
  if (shaderMode === 0) {
    // Draw as wireframe using LINE_STRIP
    console.log("Drawing: Wireframe");
    gl.drawElements(
      gl.LINE_STRIP,
      indices.length,
      gl.UNSIGNED_SHORT,
      indexBuffer
    );
  } else if (shaderMode === 1) {
    // Draw with Phong shading using TRIANGLE_STRIP
    console.log("Drawing: Phong Shading");
    gl.drawElements(
      gl.TRIANGLE_STRIP,
      indices.length,
      gl.UNSIGNED_SHORT,
      indexBuffer
    );
  } else {
    // Draw with Gouraud shading using TRIANGLE_STRIP
    console.log("Drawing: Gouraud Shading");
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
  console.log("rangeV: ", rangeV);
  console.log("dv: ", dv);
  console.log("du: ", du);
  console.log("rangeU", rangeU);
  vertices = [];

  indexRange = 0;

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
  Function Name: generateBreatherSurface()
  Explanation: This function generates the breather surface 
                by using the vertex, normal, and index generators.
*/
function generateBreatherSurface() {
  generateBreatherVertices();
  generateBreatherIndices();
  generateBreatherNormals();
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

var prevPhi = 0;
var phi = 0;
var theta = 0;
var prevX;
var prevTheta = 0;
var prevY;

/*
  Function Name: processBuffers()
  Explanation: This function sets up buffers for color, vertices, normals, and indices.
               It binds buffers, sets up vertex attributes, and enables them.
*/
function processBuffers(color, vertices, normals, indices) {
  // Create an array of colors with the specified color for each vertex
  var colors = [];
  for (var i = 0; i < vertices.length; i++) colors.push(color);

  // Create and bind a buffer for colors
  var cBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, cBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, flatten(colors), gl.STATIC_DRAW);

  // Set up the attribute pointer for color and enable it
  var vColor = gl.getAttribLocation(program, "vColor");
  gl.vertexAttribPointer(vColor, 4, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(vColor);

  // Create and bind a buffer for vertices
  var vBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, flatten(vertices), gl.STATIC_DRAW);

  // Set up the attribute pointer for vertices and enable it
  var vPosition = gl.getAttribLocation(program, "vPosition");
  gl.vertexAttribPointer(vPosition, 4, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(vPosition);

  // Create and bind a buffer for normals
  var nBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, nBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, flatten(normals), gl.STATIC_DRAW);

  // Set up the attribute pointer for normals and enable it
  var vNormal = gl.getAttribLocation(program, "vNormal");
  gl.vertexAttribPointer(vNormal, 4, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(vNormal);

  // Create and bind a buffer for indices
  indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint16Array(indices),
    gl.STATIC_DRAW
  );

  console.log("Buffers processed.");
}

/*
  Function Name: cameraMovement()
  Explanation: This function calculates the camera movement.
*/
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

/*
  Function Name: dragObject()
  Explanation: This function enables an HTML element to be dragged.
*/
function dragObject(elmnt) {
  // Initialize position variables
  var position0 = 0,
    position1 = 0,
    position2 = 0,
    position3 = 0;

  // Set up the onmousedown event handler
  elmnt.onmousedown = startDrag;

  // Event handler for starting the drag operation
  function startDrag(e) {
    e = e || window.event;
    e.preventDefault();

    // Store initial mouse positions
    position2 = e.clientX;
    position3 = e.clientY;

    // Set up event handlers for mousemove and mouseup
    document.onmouseup = endDrag;
    document.onmousemove = duringDrag;
  }

  // Event handler for dragging the element
  function duringDrag(e) {
    e = e || window.event;
    e.preventDefault();

    // Calculate the change in mouse position
    position0 = position2 - e.clientX;
    position1 = position3 - e.clientY;
    position2 = e.clientX;
    position3 = e.clientY;

    // Update the element's position
    elmnt.style.top = elmnt.offsetTop - position1 + "px";
    elmnt.style.left = elmnt.offsetLeft - position0 + "px";
  }

  // Event handler for ending the drag operation
  function endDrag() {
    // Stop moving when the mouse button is released
    document.onmouseup = null;
    document.onmousemove = null;
  }
}

/*
  Function Name: func_camera()
  Explanation: This function handles the camera movement.
*/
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
