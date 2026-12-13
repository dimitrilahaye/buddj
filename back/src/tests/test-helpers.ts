import chai from "chai";
import cap from "chai-as-promised";
import sinonChai from "sinon-chai";
import { test, describe } from "mocha";

const expect = chai.expect;

chai.use(sinonChai);
chai.use(cap);

export { test };

export default expect;
