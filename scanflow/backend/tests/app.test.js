const supertest = require("supertest");
const expect = require("expect");
const app = require("../app");
const db = require("../db");
const ImagingCase = require("../models/imagingCase");

const request = supertest(app);
const endpoint = "/api/cases";

describe(endpoint, () => {
  beforeAll(async () => db.connect());
  afterAll(async () => db.close());

  test("returns imaging cases", async () => {
    const res = await request.get(endpoint);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBeTruthy();
  });

  test("creates and deletes an imaging case", async () => {
    const createResponse = await request
      .post(endpoint)
      .send({
        examName: "Demo CT",
        modality: "CT",
        priority: "Urgent",
        status: "Waiting",
        site: "Demo Clinic",
        note: "Fictional demo note",
      });

    expect(createResponse.status).toBe(201);
    expect(createResponse.body).toMatchObject({
      examName: "Demo CT",
      modality: "CT",
      priority: "Urgent",
      status: "Waiting",
      site: "Demo Clinic",
      note: "Fictional demo note",
      image: "/images/abdomen-ct.png",
    });

    const deleteResponse = await request.delete(
      `${endpoint}/${createResponse.body._id}`
    );
    expect(deleteResponse.status).toBe(204);
    expect(await ImagingCase.findById(createResponse.body._id)).toBeFalsy();
  });
});
