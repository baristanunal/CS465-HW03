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

/*

//****************************************************************************************************
// Global Variables
//****************************************************************************************************

// program variables
var canvas;
var gl;
var program;

var projectionMatrix;
var modelViewMatrix;

var instanceMatrix;

var modelViewMatrixLoc;

// shader variables
var lightPosition = vec4(1.0, 1.0, 1.0, 0.0);
var lightAmbient = vec4(0.2, 0.2, 0.2, 1.0);
var lightDiffuse = vec4(1.0, 1.0, 1.0, 1.0);
var lightSpecular = vec4(1.0, 1.0, 1.0, 1.0);

var materialAmbient = vec4(1.0, 0.0, 1.0, 1.0);
var materialDiffuse = vec4(1.0, 0.8, 0.0, 1.0);
var materialSpecular = vec4(1.0, 0.8, 0.0, 1.0);
var materialShininess = 100.0;

var ctm;
var ambientColor, diffuseColor, specularColor;

// object variables
var pointsArray = [];
var normalsArray = [];

var vBuffer;
var modelViewLoc;

*/

var gl;
var points = [];
var uRange = 180;
var vRange = 180;
var aaValue = 1.0;
var du = 10; // initial du value
var dv = 10; // initial dv value

var uSlider, vSlider, aaSlider, duSlider, dvSlider;

window.onload = function init() {
  console.log("Initializing...");

  var canvas = document.getElementById("breatherCanvas");
  console.log("Canvas initialized.");
  gl = WebGLUtils.setupWebGL(canvas);
  if (!gl) {
    alert("WebGL isn't available");
  }


  console.log("Setting up canvas...");

  document.getElementById("gl-canvas").style.left = canvas.offsetLeft + "px";
  document.getElementById("gl-canvas").style.top = canvas.offsetTop + "px";

  console.log("Setting up overlay...");

  // 

  //
  //  Configure WebGL
  //
  console.log("Configuring WebGL...");

  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(1.0, 1.0, 1.0, 1.0);
  console.log("Initializing shaders...");

  // Load shaders and initialize attribute buffers
  var program = initShaders(gl, "vertex-shader", "fragment-shader");
  console.log("Shaders initialized.");
  gl.useProgram(program);


  console.log("Setting up buffers -- onload");
  // Set up buffers and attributes
  var bufferId = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bufferId);

  console.log("Setting up attributes -- onload");
  var vPosition = gl.getAttribLocation(program, "vPosition");
  gl.vertexAttribPointer(vPosition, 4, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(vPosition);

  console.log("Setting up normals -- onload");
  var vNormal = gl.getAttribLocation(program, "vNormal");
  gl.vertexAttribPointer(vNormal, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(vNormal);

  console.log("Setting up sliders -- onload");
  // Set up sliders and their event listeners
  setupSliders();
  console.log("Rendering...");
  render();
};

function setupSliders() {
  console.log("Setting up sliders");


  uSlider = document.getElementById("slider0");
  uSlider.childNodes[1].addEventListener("input", function (event) {
    uRange = event.target.value;
    console.log(" uRange::  ", uRange);
  });

  vSlider = document.getElementById("slider1");
  vSlider.childNodes[1].addEventListener("input", function (event) {
    vRange = event.target.value;
    console.log(" vRange::  ", vRange);
  });

  aaSlider = document.getElementById("slider2");
  aaSlider.childNodes[1].addEventListener("input", function (event) {
    aaValue = event.target.value / 10.0; // adjust scale if needed
    console.log(" aaValue::  ", aaValue);
  });

  duSlider = document.getElementById("slider3");
  duSlider.childNodes[1].addEventListener("input", function (event) {
    du = event.target.value;
    console.log(" du::  ", du);
  });

  dvSlider = document.getElementById("slider4");
  dvSlider.childNodes[1].addEventListener("input", function (event) {
    dv = event.target.value;
    console.log(" dv::  ", dv);
  });
}

function render() {
  points = [];
  var u, v;
  for (u = -uRange; u <= uRange; u += du) {
    for (v = -vRange; v <= vRange; v += dv) {
      var breatherPoint = generateBreatherPoint(u, v);
      points.push(breatherPoint);
    }
  }

  // Load data into the GPU
  gl.bufferData(gl.ARRAY_BUFFER, flatten(points), gl.STATIC_DRAW);

  // Associate shader variables with buffer data
  var vPosition = gl.getAttribLocation(program, "vPosition");
  gl.vertexAttribPointer(vPosition, 4, gl.FLOAT, false, 28, 0);
  gl.enableVertexAttribArray(vPosition);

  var vNormal = gl.getAttribLocation(program, "vNormal");
  gl.vertexAttribPointer(vNormal, 3, gl.FLOAT, false, 28, 16);
  gl.enableVertexAttribArray(vNormal);

  // Set uniform variables
  var ambientProduct = mult(lightAmbient, materialAmbient);
  var diffuseProduct = mult(lightDiffuse, materialDiffuse);
  var specularProduct = mult(lightSpecular, materialSpecular);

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
  gl.uniform4fv(
    gl.getUniformLocation(program, "lightPosition"),
    flatten(lightPosition)
  );
  gl.uniform1f(gl.getUniformLocation(program, "shininess"), materialShininess);

  var modelViewMatrix = lookAt(eye, at, up);
  var projectionMatrix = ortho(left, right, bottom, ytop, near, far);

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

  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLE_FAN, 0, points.length);
}

function generateBreatherPoint(u, v) {
  var wsqr = 1 - aaValue * aaValue;
  var w = Math.sqrt(wsqr);
  var denom =
    aaValue *
    (Math.pow(w * Math.cosh(aaValue * u), 2) +
      Math.pow(aaValue * Math.sin(w * v), 2));

  var x =
    -u + (2 * wsqr * Math.cosh(aaValue * u) * Math.sinh(aaValue * u)) / denom;
  var y =
    (2 *
      w *
      Math.cosh(aaValue * u) *
      (-(w * Math.cos(v) * Math.cos(w * v)) - Math.sin(v) * Math.sin(w * v))) /
    denom;
  var z =
    (2 *
      w *
      Math.cosh(aaValue * u) *
      (-(w * Math.sin(v) * Math.cos(w * v)) + Math.cos(v) * Math.sin(w * v))) /
    denom;

  // Calculate normal using cross product
  var du = 0.01;
  var dv = 0.01;
  var p1 = generateBreatherPoint(u, v);
  var p2 = generateBreatherPoint(u + du, v);
  var p3 = generateBreatherPoint(u, v + dv);

  var tangent1 = subtract(p2, p1);
  var tangent2 = subtract(p3, p1);
  var normal = cross(tangent1, tangent2);

  return vec4(x, y, z, 1.0, normalize(normal));
}
